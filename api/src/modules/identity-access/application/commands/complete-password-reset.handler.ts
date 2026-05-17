import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CompletePasswordResetCommand } from './complete-password-reset.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  UnitOfWork 
} from '../repositories';
import { PasswordHasher, BreachCheckPort, RateLimiterPort } from '../ports';
import { EmailAddress, MobileNumber, RawPassword, UserAccount } from '../../domain';
import { AccountStatus } from '../../domain/enums';
import * as crypto from 'crypto';

@CommandHandler(CompletePasswordResetCommand)
export class CompletePasswordResetHandler implements ICommandHandler<CompletePasswordResetCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('PasswordHasher') private readonly passwordHasher: PasswordHasher,
    @Inject('BreachCheckPort') private readonly breachCheckPort: BreachCheckPort,
    @Inject('RateLimiterPort') private readonly rateLimiterPort: RateLimiterPort
  ) {}

  async execute(command: CompletePasswordResetCommand): Promise<Result> {
    const rateLimitKey = `complete-reset:${command.ipAddress || command.identifier}`;
    const allowed = await this.rateLimiterPort.tryConsume(rateLimitKey, 5, 60);
    if (!allowed) {
      return Result.failure(
        Error.create('E-RESET-RATE-LIMITED', 'Too many attempts. Please try again later.')
      );
    }

    let account: UserAccount | null = null;
    if (command.identifier.includes('@')) {
      const emailRes = EmailAddress.create(command.identifier);
      if (emailRes.isSuccess) account = await this.accountRepo.getByEmail(emailRes.value);
    } else {
      const mobileRes = MobileNumber.create(command.identifier);
      if (mobileRes.isSuccess) account = await this.accountRepo.getByMobile(mobileRes.value);
    }

    if (!account) {
      return Result.failure(
        Error.create('E-RESET-INVALID-CREDENTIALS', 'Invalid credentials or token')
      );
    }

    if (account.status !== AccountStatus.Active) {
      return Result.failure(
        Error.create('E-RESET-INVALID-CREDENTIALS', 'Account is not active')
      );
    }

    // 1. Password Policy Check
    const passwordRes = RawPassword.create(command.newPassword, true);
    if (passwordRes.isFailure) {
      return Result.failure(passwordRes.error!);
    }

    const rawPassword = passwordRes.value;

    // 2. Breach Check
    const isBreached = await this.breachCheckPort.isBreached(rawPassword);
    if (isBreached) {
      return Result.failure(
        Error.create('E-RESET-PASSWORD-BREACHED', 'This password has appeared in a data breach. Please choose another.')
      );
    }

    // 3. Verify Token and Update Password
    const tokenHash = crypto.createHash('sha256').update(command.resetToken).digest('hex');
    const newPasswordHash = await this.passwordHasher.hash(rawPassword);

    const resetRes = account.completePasswordReset(tokenHash, newPasswordHash.value, new Date());
    if (resetRes.isFailure) {
      return resetRes;
    }

    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
