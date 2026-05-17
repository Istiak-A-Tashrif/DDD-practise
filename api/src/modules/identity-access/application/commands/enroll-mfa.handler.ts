import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { EnrollMfaCommand } from './enroll-mfa.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { UserAccountRepository } from '../repositories';
import { TotpProvider } from '../ports';
import { UserAccountId } from '../../domain';
import { AccountStatus } from '../../domain/enums';

export interface EnrollMfaResult {
  SecretRef: string;
  ProvisioningUri: string;
}

@CommandHandler(EnrollMfaCommand)
export class EnrollMfaHandler implements ICommandHandler<EnrollMfaCommand, Result<EnrollMfaResult>> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('TotpProvider') private readonly totpProvider: TotpProvider
  ) {}

  async execute(command: EnrollMfaCommand): Promise<Result<EnrollMfaResult>> {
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
        Error.create('E-MFA-INVALID-STATE', 'MFA enrollment is only permitted on Active accounts')
      );
    }

    const enrollment = await this.totpProvider.enroll(account.credential.email.value);

    return Result.success({
      SecretRef: enrollment.SecretRef,
      ProvisioningUri: enrollment.ProvisioningUri
    });
  }
}
