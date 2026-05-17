import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ActivateAccountCommand } from './activate-account.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  OtpChallengeRepository, 
  UnitOfWork 
} from '../repositories';
import { 
  RateLimiterPort 
} from '../ports';
import { 
  UserAccountId, 
  OtpPurpose 
} from '../../domain';
import { OtpHelper } from '../helpers/otp-helper';

@CommandHandler(ActivateAccountCommand)
export class ActivateAccountHandler implements ICommandHandler<ActivateAccountCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('OtpChallengeRepository') private readonly otpRepo: OtpChallengeRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('RateLimiterPort') private readonly rateLimiterPort: RateLimiterPort
  ) {}

  async execute(command: ActivateAccountCommand): Promise<Result> {
    const rateLimitKey = `activate:${command.userId}`;
    const allowed = await this.rateLimiterPort.tryConsume(rateLimitKey, 5, 60);
    if (!allowed) {
      return Result.failure(
        Error.create('E-OTP-RATE-LIMITED', 'Too many verification attempts')
      );
    }

    const userIdRes = UserAccountId.create(command.userId);
    if (userIdRes.isFailure) {
      return Result.failure(Error.create('E-OTP-INVALID', 'Invalid User ID format'));
    }
    const userId = userIdRes.value;

    const challenge = await this.otpRepo.getActiveByAccountAndPurpose(userId, OtpPurpose.Activation);
    if (!challenge) {
      return Result.failure(
        Error.create('E-OTP-NOT-FOUND', 'No active activation challenge found')
      );
    }

    const submittedHash = OtpHelper.hashCode(command.otpCode);
    const verifyRes = challenge.verify(submittedHash, new Date());

    if (verifyRes.isFailure) {
      await this.otpRepo.update(challenge);
      await this.unitOfWork.saveChanges();
      return verifyRes;
    }

    const account = await this.accountRepo.getById(userId);
    if (!account) {
      return Result.failure(
        Error.create('E-OTP-ACCOUNT-NOT-FOUND', 'Associated user account not found')
      );
    }

    const activateRes = account.activate();
    if (activateRes.isFailure) {
      return activateRes;
    }

    await this.accountRepo.update(account);
    await this.otpRepo.update(challenge);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
