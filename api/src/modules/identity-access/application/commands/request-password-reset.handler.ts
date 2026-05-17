import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RequestPasswordResetCommand } from './request-password-reset.command';
import { Result } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  OtpChallengeRepository, 
  UnitOfWork 
} from '../repositories';
import { 
  OtpDeliveryPort, 
  RateLimiterPort 
} from '../ports';
import { 
  EmailAddress, 
  MobileNumber, 
  OtpPurpose, 
  OtpChallenge,
  UserAccount
} from '../../domain';
import { AccountStatus } from '../../domain/enums';
import { OtpHelper } from '../helpers/otp-helper';

@CommandHandler(RequestPasswordResetCommand)
export class RequestPasswordResetHandler implements ICommandHandler<RequestPasswordResetCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('OtpChallengeRepository') private readonly otpRepo: OtpChallengeRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('OtpDeliveryPort') private readonly otpDeliveryPort: OtpDeliveryPort,
    @Inject('RateLimiterPort') private readonly rateLimiterPort: RateLimiterPort
  ) {}

  async execute(command: RequestPasswordResetCommand): Promise<Result> {
    const rateLimitKey = `reset:${command.ipAddress || command.identifier}`;
    const allowed = await this.rateLimiterPort.tryConsume(rateLimitKey, 3, 60);
    if (!allowed) {
      // Return success to avoid enumeration even on rate limit, or we can return rate limit error.
      // Usually returning rate limit error is acceptable since it applies to the IP.
      return Result.success();
    }

    let account: UserAccount | null = null;
    if (command.identifier.includes('@')) {
      const emailRes = EmailAddress.create(command.identifier);
      if (emailRes.isSuccess) account = await this.accountRepo.getByEmail(emailRes.value);
    } else {
      const mobileRes = MobileNumber.create(command.identifier);
      if (mobileRes.isSuccess) account = await this.accountRepo.getByMobile(mobileRes.value);
    }

    // No user enumeration: Return generic success if account not found
    if (!account) {
      return Result.success();
    }

    // Only allow active accounts to reset password (suspended/deactivated should not)
    if (account.status !== AccountStatus.Active) {
      return Result.success();
    }

    // Invalidate existing reset challenges
    const activeChallenge = await this.otpRepo.getActiveByAccountAndPurpose(account.id, OtpPurpose.PasswordReset);
    if (activeChallenge) {
      activeChallenge.markExpired();
      await this.otpRepo.update(activeChallenge);
    }

    const plaintextOtp = OtpHelper.generateCode();
    const otpHash = OtpHelper.hashCode(plaintextOtp);
    const challenge = OtpChallenge.issue(account.id, OtpPurpose.PasswordReset, otpHash, 15); // 15 mins for reset

    await this.otpRepo.add(challenge);
    await this.unitOfWork.saveChanges();

    await this.otpDeliveryPort.send(
      account.credential.mobile.value, 
      plaintextOtp, 
      OtpPurpose.PasswordReset
    );

    return Result.success();
  }
}
