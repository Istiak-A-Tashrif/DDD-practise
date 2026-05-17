import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DisableMfaCommand } from './disable-mfa.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  UnitOfWork 
} from '../repositories';
import { PasswordHasher } from '../ports';
import { UserAccountId } from '../../domain';
import { AccountStatus } from '../../domain/enums';

@CommandHandler(DisableMfaCommand)
export class DisableMfaHandler implements ICommandHandler<DisableMfaCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('PasswordHasher') private readonly passwordHasher: PasswordHasher
  ) {}

  async execute(command: DisableMfaCommand): Promise<Result> {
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
        Error.create('E-MFA-INVALID-STATE', 'MFA management is only permitted on Active accounts')
      );
    }

    // Require password re-authentication to disable MFA
    const isPasswordValid = await this.passwordHasher.verify(
      ({ value: command.password } as any), 
      account.credential.passwordHash
    );
    if (!isPasswordValid) {
      return Result.failure(
        Error.create('E-MFA-AUTH-FAILED', 'Invalid password. Re-authentication required to disable MFA.')
      );
    }

    account.disableMfa();

    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
