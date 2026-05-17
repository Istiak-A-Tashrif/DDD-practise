import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ProvisionCredentialCommand } from './provision-credential.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  OtpChallengeRepository, 
  UnitOfWork 
} from '../repositories';
import { 
  PasswordHasher, 
  BreachCheckPort, 
  OtpDeliveryPort, 
  RateLimiterPort 
} from '../ports';
import { 
  UserAccount, 
  OtpChallenge, 
  UserAccountId, 
  EmailAddress, 
  MobileNumber, 
  Credential, 
  RawPassword, 
  OtpPurpose 
} from '../../domain';
import { UserRole } from '../../domain/enums';
import { OtpHelper } from '../helpers/otp-helper';

@CommandHandler(ProvisionCredentialCommand)
export class ProvisionCredentialHandler implements ICommandHandler<ProvisionCredentialCommand, Result<{ UserId: string }>> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('OtpChallengeRepository') private readonly otpRepo: OtpChallengeRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('PasswordHasher') private readonly passwordHasher: PasswordHasher,
    @Inject('BreachCheckPort') private readonly breachCheckPort: BreachCheckPort,
    @Inject('OtpDeliveryPort') private readonly otpDeliveryPort: OtpDeliveryPort,
    @Inject('RateLimiterPort') private readonly rateLimiterPort: RateLimiterPort
  ) {}

  async execute(command: ProvisionCredentialCommand): Promise<Result<{ UserId: string }>> {
    // 1. Rate limit check
    const rateLimitKey = `register:${command.ipAddress || command.email}`;
    const allowed = await this.rateLimiterPort.tryConsume(rateLimitKey, 10, 60);
    if (!allowed) {
      return Result.failure(
        Error.create('E-REG-RATE-LIMITED', 'Too many registration requests from this origin')
      );
    }

    // 2. Validate email, mobile, and password formatting using Value Objects
    const emailRes = EmailAddress.create(command.email);
    if (emailRes.isFailure) {
      return Result.failure(Error.create('E-REG-INVALID-EMAIL', emailRes.error!.message));
    }

    const mobileRes = MobileNumber.create(command.mobile);
    if (mobileRes.isFailure) {
      return Result.failure(Error.create('E-REG-INVALID-MOBILE', mobileRes.error!.message));
    }

    const passwordRes = RawPassword.create(command.password, false);
    if (passwordRes.isFailure) {
      return Result.failure(passwordRes.error!);
    }

    const email = emailRes.value;
    const mobile = mobileRes.value;
    const rawPassword = passwordRes.value;

    // 3. Uniqueness pre-checks
    const [emailExists, mobileExists] = await Promise.all([
      this.accountRepo.emailExists(email),
      this.accountRepo.mobileExists(mobile)
    ]);

    if (emailExists || mobileExists) {
      return Result.failure(
        Error.create('E-REG-DUPLICATE', 'Email or mobile number is already in use')
      );
    }

    // 4. Breach check
    const isBreached = await this.breachCheckPort.isBreached(rawPassword);
    if (isBreached) {
      return Result.failure(
        Error.create('E-REG-PASSWORD-BREACHED', 'This password was found in a known data breach')
      );
    }

    // 5. Hash password using Argon2id
    const passwordHash = await this.passwordHasher.hash(rawPassword);

    // 6. Build the aggregate instance
    const credential = Credential.create(email, mobile, passwordHash).value;
    const accountId = UserAccountId.generate();
    
    let resolvedRole = UserRole.JobSeeker;
    if (Object.values(UserRole).includes(command.role as UserRole)) {
      resolvedRole = command.role as UserRole;
    }

    const account = UserAccount.provision(accountId, credential, resolvedRole);

    // 7. Issue the short-lived Activation OTP
    const plaintextOtp = OtpHelper.generateCode();
    const otpHash = OtpHelper.hashCode(plaintextOtp);
    const challenge = OtpChallenge.issue(accountId, OtpPurpose.Activation, otpHash, 5);

    // 8. Atomic database transaction persistence mapping
    await this.accountRepo.add(account);
    await this.otpRepo.add(challenge);
    await this.unitOfWork.saveChanges();

    // 9. Dispatch plaintext code to the target device
    await this.otpDeliveryPort.send(mobile.value, plaintextOtp, OtpPurpose.Activation);

    return Result.success({ UserId: accountId.value });
  }
}
