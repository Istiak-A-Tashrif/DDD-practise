import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { VerifyMfaChallengeCommand } from './verify-mfa-challenge.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  UnitOfWork 
} from '../repositories';
import { 
  JwtSigner, 
  TotpProvider, 
  RateLimiterPort 
} from '../ports';
import { 
  UserAccountId, 
  DeviceFingerprint, 
  AccessTokenSpec 
} from '../../domain';
import { OtpHelper } from '../helpers/otp-helper';

export interface VerifyMfaResult {
  AccessToken: string;
  RefreshToken: string;
}

@CommandHandler(VerifyMfaChallengeCommand)
export class VerifyMfaChallengeHandler implements ICommandHandler<VerifyMfaChallengeCommand, Result<VerifyMfaResult>> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('JwtSigner') private readonly jwtSigner: JwtSigner,
    @Inject('TotpProvider') private readonly totpProvider: TotpProvider,
    @Inject('RateLimiterPort') private readonly rateLimiterPort: RateLimiterPort
  ) {}

  async execute(command: VerifyMfaChallengeCommand): Promise<Result<VerifyMfaResult>> {
    // 1. Rate limiting check (5 attempts / 1 min)
    const rateLimitKey = `verify-mfa:${command.userId}`;
    const allowed = await this.rateLimiterPort.tryConsume(rateLimitKey, 5, 60);
    if (!allowed) {
      return Result.failure(
        Error.create('E-MFA-RATE-LIMITED', 'Too many MFA verification attempts')
      );
    }

    const userIdRes = UserAccountId.create(command.userId);
    if (userIdRes.isFailure) {
      return Result.failure(Error.create('E-MFA-INVALID', 'Invalid User ID format'));
    }
    const userId = userIdRes.value;

    const account = await this.accountRepo.getById(userId);
    if (!account) {
      return Result.failure(
        Error.create('E-MFA-ACCOUNT-NOT-FOUND', 'User account not found')
      );
    }

    // 2. Lockout state check
    const now = new Date();
    if (account.lockState.isLocked && account.lockState.lockedUntilUtc && now < account.lockState.lockedUntilUtc) {
      return Result.failure(
        Error.create('E-LOGIN-ACCOUNT-LOCKED', 'Account is locked. Please try again later.')
      );
    }

    // 3. Dual-path verification: Try Backup Code first, then TOTP
    let mfaVerified = false;
    const codeHash = OtpHelper.hashCode(command.code);
    const redeemRes = account.redeemBackupCode(codeHash, now);

    if (redeemRes.isSuccess) {
      mfaVerified = true;
    } else {
      // Fallback to TOTP code check if MFA configuration exists
      if (account.mfa.enabled && account.mfa.method === 'Totp') {
        const isTotpValid = await this.totpProvider.verify(
          account.mfa.secretRef!,
          command.code
        );
        if (isTotpValid) {
          mfaVerified = true;
        }
      }
    }

    if (!mfaVerified) {
      // Increment aggregate failed counter. Lock after 3 failures for 15 mins.
      account.recordOtpFailure(3, 15, now);
      if (account.lockState.failedOtpCount >= 3) {
        const lockoutEnd = new Date(now.getTime() + 15 * 60 * 1000);
        account.lock(lockoutEnd, now);
      }

      await this.accountRepo.update(account);
      await this.unitOfWork.saveChanges();

      return Result.failure(
        Error.create('E-MFA-INVALID-CODE', 'Invalid MFA verification code')
      );
    }

    // 4. Success path: Issue Session & Tokens
    const { RefreshToken, RefreshTokenHash } = await this.jwtSigner.issueRefreshToken();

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

    const session = account.sessions[account.sessions.length - 1];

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

    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success({
      AccessToken: accessToken,
      RefreshToken: RefreshToken
    });
  }
}
