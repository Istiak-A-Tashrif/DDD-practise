import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ConfirmMfaEnrollmentCommand } from './confirm-mfa-enrollment.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  UnitOfWork 
} from '../repositories';
import { TotpProvider } from '../ports';
import { UserAccountId } from '../../domain';
import { AccountStatus } from '../../domain/enums';
import { OtpHelper } from '../helpers/otp-helper';

export interface ConfirmMfaResult {
  BackupCodes: string[];
}

@CommandHandler(ConfirmMfaEnrollmentCommand)
export class ConfirmMfaEnrollmentHandler implements ICommandHandler<ConfirmMfaEnrollmentCommand, Result<ConfirmMfaResult>> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('TotpProvider') private readonly totpProvider: TotpProvider
  ) {}

  async execute(command: ConfirmMfaEnrollmentCommand): Promise<Result<ConfirmMfaResult>> {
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

    if (account.status !== AccountStatus.Active) {
      return Result.failure(
        Error.create('E-MFA-INVALID-STATE', 'MFA activation is only permitted on Active accounts')
      );
    }

    // Enforce verify-before-activate confirmation step
    const isValid = await this.totpProvider.verify(command.secretRef, command.code);
    if (!isValid) {
      return Result.failure(
        Error.create('E-MFA-CONFIRM-FAILED', 'Invalid verification code')
      );
    }

    // Generate exactly 8 standard single-use backup recovery codes
    const plaintextBackupCodes: string[] = [];
    const hashedBackupCodes: string[] = [];

    for (let i = 0; i < 8; i++) {
      // Generate standard 8-character uppercase backup recovery string
      const rawCode = Math.random().toString(36).substring(2, 10).toUpperCase();
      plaintextBackupCodes.push(rawCode);
      hashedBackupCodes.push(OtpHelper.hashCode(rawCode));
    }

    // Apply change to UserAccount aggregate
    const enableRes = account.enableMfa('Totp', command.secretRef, hashedBackupCodes);
    if (enableRes.isFailure) {
      return Result.failure(enableRes.error!);
    }

    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success({
      BackupCodes: plaintextBackupCodes
    });
  }
}
