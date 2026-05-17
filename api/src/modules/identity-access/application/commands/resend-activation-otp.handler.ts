import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ResendActivationOtpCommand } from './resend-activation-otp.command';
import { Result, Error } from '@building-blocks/domain';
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
  UserAccountId, 
  OtpPurpose, 
  OtpChallenge 
} from '../../domain';
import { AccountStatus } from '../../domain/enums';
import { OtpHelper } from '../helpers/otp-helper';

@CommandHandler(ResendActivationOtpCommand)
export class ResendActivationOtpHandler implements ICommandHandler<ResendActivationOtpCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('OtpChallengeRepository') private readonly otpRepo: OtpChallengeRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('OtpDeliveryPort') private readonly otpDeliveryPort: OtpDeliveryPort,
    @Inject('RateLimiterPort') private readonly rateLimiterPort: RateLimiterPort
  ) {}

  async execute(command: ResendActivationOtpCommand): Promise<Result> {
    const rateLimitKey = `resend-otp:${command.userId}`;
    const allowed = await this.rateLimiterPort.tryConsume(rateLimitKey, 3, 60); // Max 3 resends per min
    if (!allowed) {
      return Result.failure(
        Error.create('E-OTP-RATE-LIMITED', 'Too many OTP resend requests')
      );
    }

    const userIdRes = UserAccountId.create(command.userId);
    if (userIdRes.isFailure) {
      return Result.failure(Error.create('E-OTP-INVALID', 'Invalid User ID format'));
    }
    const userId = userIdRes.value;

    const account = await this.accountRepo.getById(userId);
    if (!account) {
      return Result.failure(
        Error.create('E-OTP-ACCOUNT-NOT-FOUND', 'User account not found')
      );
    }

    if (account.status !== AccountStatus.PendingActivation) {
      return Result.failure(
        Error.create('E-OTP-INVALID-STATE', 'User account is already active or suspended')
      );
    }

    // Invalidate any outstanding active Activation challenges first
    const activeChallenge = await this.otpRepo.getActiveByAccountAndPurpose(userId, OtpPurpose.Activation);
    if (activeChallenge) {
      activeChallenge.markExpired();
      await this.otpRepo.update(activeChallenge);
    }

    // Issue a brand new short-lived Activation challenge
    const plaintextOtp = OtpHelper.generateCode();
    const otpHash = OtpHelper.hashCode(plaintextOtp);
    const newChallenge = OtpChallenge.issue(userId, OtpPurpose.Activation, otpHash, 5);

    await this.otpRepo.add(newChallenge);
    await this.unitOfWork.saveChanges();

    // Send code to mobile
    await this.otpDeliveryPort.send(account.credential.mobile.value, plaintextOtp, OtpPurpose.Activation);

    return Result.success();
  }
}
