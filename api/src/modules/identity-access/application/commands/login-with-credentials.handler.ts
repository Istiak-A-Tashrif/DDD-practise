import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { LoginWithCredentialsCommand } from './login-with-credentials.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  UnitOfWork 
} from '../repositories';
import { 
  PasswordHasher, 
  JwtSigner, 
  RateLimiterPort 
} from '../ports';
import { 
  UserAccountId, 
  EmailAddress, 
  MobileNumber, 
  DeviceFingerprint, 
  AccessTokenSpec,
  UserAccount
} from '../../domain';
import { AccountStatus } from '../../domain/enums';

export interface LoginResult {
  AccessToken?: string;
  RefreshToken?: string;
  RequiresMfa?: boolean;
  UserId?: string;
}

@CommandHandler(LoginWithCredentialsCommand)
export class LoginWithCredentialsHandler implements ICommandHandler<LoginWithCredentialsCommand, Result<LoginResult>> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('PasswordHasher') private readonly passwordHasher: PasswordHasher,
    @Inject('JwtSigner') private readonly jwtSigner: JwtSigner,
    @Inject('RateLimiterPort') private readonly rateLimiterPort: RateLimiterPort
  ) {}

  async execute(command: LoginWithCredentialsCommand): Promise<Result<LoginResult>> {
    // 1. IP Throttling / Rate Limit Check (10/min -> 5-min throttle)
    const rateLimitKey = `login:${command.ipAddress || command.identifier}`;
    const allowed = await this.rateLimiterPort.tryConsume(rateLimitKey, 10, 60);
    if (!allowed) {
      return Result.failure(
        Error.create('E-LOGIN-RATE-LIMITED', 'Too many login attempts. Please try again in 5 minutes.')
      );
    }

    // 2. Auto-detect identifier format (Email vs Mobile)
    let account: UserAccount | null = null;
    const isEmail = command.identifier.includes('@');

    if (isEmail) {
      const emailRes = EmailAddress.create(command.identifier);
      if (emailRes.isSuccess) {
        account = await this.accountRepo.getByEmail(emailRes.value);
      }
    } else {
      const mobileRes = MobileNumber.create(command.identifier);
      if (mobileRes.isSuccess) {
        account = await this.accountRepo.getByMobile(mobileRes.value);
      }
    }

    // 3. Prevent Timing Attacks / User Enumeration
    if (!account) {
      // Execute a constant-time hashing dummy verification
      await this.passwordHasher.hash({ value: 'DummyPassword123!' } as any);
      return Result.failure(
        Error.create('E-LOGIN-INVALID-CREDENTIALS', 'Invalid email/mobile or password')
      );
    }

    // 4. Lockout Check (Auto-expiry lockedUntil check)
    const now = new Date();
    if (account.lockState.isLocked && account.lockState.lockedUntilUtc && now < account.lockState.lockedUntilUtc) {
      return Result.failure(
        Error.create('E-LOGIN-ACCOUNT-LOCKED', 'Account is locked. Please try again later.')
      );
    }

    // 5. Credentials Password verification
    const isValidPassword = await this.passwordHasher.verify(
      ({ value: command.password } as any),
      account.credential.passwordHash
    );

    if (!isValidPassword) {
      // Increment aggregate failed counter
      account.recordFailedLogin(command.identifier, 'Invalid password credential', now);
      
      // Auto lockout after 5 consecutive failures for 15 mins
      if (account.lockState.failedLoginCount >= 5) {
        const lockoutEnd = new Date(now.getTime() + 15 * 60 * 1000);
        account.lock(lockoutEnd, now);
      }

      await this.accountRepo.update(account);
      await this.unitOfWork.saveChanges();

      return Result.failure(
        Error.create('E-LOGIN-INVALID-CREDENTIALS', 'Invalid email/mobile or password')
      );
    }

    // 6. Transition & Precondition checks based on status
    if (account.status === AccountStatus.PendingActivation) {
      return Result.failure(
        Error.create('E-LOGIN-ACCOUNT-NOT-ACTIVATED', 'Account is not activated yet')
      );
    }

    if (account.status === AccountStatus.Suspended) {
      return Result.failure(
        Error.create('E-LOGIN-ACCOUNT-BANNED', 'Account has been suspended or banned')
      );
    }

    if (account.status === AccountStatus.Deactivated) {
      return Result.failure(
        Error.create('E-LOGIN-ACCOUNT-DEACTIVATED', 'Account is deactivated')
      );
    }

    // 7. Multi-factor Authentication (MFA) check
    if (account.mfa.enabled) {
      return Result.success({
        RequiresMfa: true,
        UserId: account.id.value
      });
    }

    // 8. Happy Path - Establish session and sign JWT tokens
    const { RefreshToken, RefreshTokenHash } = await this.jwtSigner.issueRefreshToken();
    
    // Remember me extends session to 14 days, otherwise 1 hour absolute TTL
    const sessionTtlHours = command.rememberMe ? 14 * 24 : 1;
    const sessionExpires = new Date(now.getTime() + sessionTtlHours * 60 * 60 * 1000);

    const device = DeviceFingerprint.create(command.deviceFingerprint).value;
    const loginRes = account.recordSuccessfulLogin(
      command.channel,
      device,
      RefreshTokenHash,
      sessionExpires,
      now
    );

    if (loginRes.isFailure) {
      return Result.failure(loginRes.error!);
    }

    // Grab recently recorded session (last element)
    const session = account.sessions[account.sessions.length - 1];

    // Access Token carries standard user claims and permissions, expires in 1 hour
    const tokenExpires = new Date(now.getTime() + 1 * 60 * 60 * 1000);
    const spec = AccessTokenSpec.create(
      account.id.value,
      account.role,
      account.permissions,
      [],
      session.id.value,
      tokenExpires
    ).value;

    const accessToken = await this.jwtSigner.signAccessToken(spec);

    // Save transaction state
    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success({
      AccessToken: accessToken,
      RefreshToken: RefreshToken
    });
  }
}
