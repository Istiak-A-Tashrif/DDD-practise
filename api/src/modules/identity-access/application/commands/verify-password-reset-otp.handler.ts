import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { VerifyPasswordResetOtpCommand } from './verify-password-reset-otp.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  OtpChallengeRepository, 
  UnitOfWork 
} from '../repositories';
import { RateLimiterPort } from '../ports';
import { EmailAddress, MobileNumber, OtpPurpose, UserAccount } from '../../domain';
import { AccountStatus } from '../../domain/enums';
import { OtpHelper } from '../helpers/otp-helper';
import * as crypto from 'crypto';

export interface VerifyResetResult {
  ResetToken: string;
}

@CommandHandler(VerifyPasswordResetOtpCommand)
export class VerifyPasswordResetOtpHandler implements ICommandHandler<VerifyPasswordResetOtpCommand, Result<VerifyResetResult>> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('OtpChallengeRepository') private readonly otpRepo: OtpChallengeRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('RateLimiterPort') private readonly rateLimiterPort: RateLimiterPort
  ) {}

  async execute(command: VerifyPasswordResetOtpCommand): Promise<Result<VerifyResetResult>> {
    const rateLimitKey = `verify-reset:${command.ipAddress || command.identifier}`;
    const allowed = await this.rateLimiterPort.tryConsume(rateLimitKey, 5, 60);
    if (!allowed) {
      return Result.failure(
        Error.create('E-OTP-RATE-LIMITED', 'Too many attempts. Please try again later.')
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
      return Result.failure(Error.create('E-OTP-INVALID', 'Invalid OTP or account not found'));
    }

    if (account.status !== AccountStatus.Active) {
      return Result.failure(Error.create('E-OTP-INVALID', 'Invalid OTP or account not active'));
    }

    const challenge = await this.otpRepo.getActiveByAccountAndPurpose(
      account.id, 
      OtpPurpose.PasswordReset
    );

    if (!challenge) {
      return Result.failure(Error.create('E-OTP-NOT-FOUND', 'No active reset challenge found'));
    }

    const submittedHash = OtpHelper.hashCode(command.code);
    const verifyRes = challenge.verify(submittedHash, new Date());

    if (verifyRes.isFailure) {
      await this.otpRepo.update(challenge);
      await this.unitOfWork.saveChanges();
      return Result.failure(Error.create('E-OTP-INVALID', 'Invalid reset code'));
    }

    // Generate secure reset token
    const plaintextToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(plaintextToken).digest('hex');
    const now = new Date();
    const expiresOn = new Date(now.getTime() + 15 * 60 * 1000); // 15 mins to use token

    account.issuePasswordResetToken(tokenHash, expiresOn, now);

    await this.accountRepo.update(account);
    await this.otpRepo.update(challenge);
    await this.unitOfWork.saveChanges();

    return Result.success({ ResetToken: plaintextToken });
  }
}
