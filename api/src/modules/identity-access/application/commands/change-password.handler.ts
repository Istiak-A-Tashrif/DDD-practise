import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ChangePasswordCommand } from './change-password.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  UnitOfWork 
} from '../repositories';
import { PasswordHasher, BreachCheckPort } from '../ports';
import { UserAccountId, RawPassword, UserAccount } from '../../domain';

@CommandHandler(ChangePasswordCommand)
export class ChangePasswordHandler implements ICommandHandler<ChangePasswordCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('PasswordHasher') private readonly passwordHasher: PasswordHasher,
    @Inject('BreachCheckPort') private readonly breachCheckPort: BreachCheckPort
  ) {}

  async execute(command: ChangePasswordCommand): Promise<Result> {
    const userIdRes = UserAccountId.create(command.userId);
    if (userIdRes.isFailure) return Result.failure(userIdRes.error!);

    const account = await this.accountRepo.getById(userIdRes.value);
    if (!account) {
      return Result.failure(Error.create('E-CHANGE-PWD-NOT-FOUND', 'User account not found'));
    }

    // Verify Old Password
    const isValidOld = await this.passwordHasher.verify(
      ({ value: command.oldPassword } as any), 
      account.credential.passwordHash
    );

    if (!isValidOld) {
      return Result.failure(
        Error.create('E-CHANGE-PWD-INVALID-OLD', 'Incorrect current password')
      );
    }

    // Validate New Password Policy
    const passwordRes = RawPassword.create(command.newPassword, false);
    if (passwordRes.isFailure) {
      return Result.failure(passwordRes.error!);
    }
    const rawPassword = passwordRes.value;

    // Breach Check
    const isBreached = await this.breachCheckPort.isBreached(rawPassword);
    if (isBreached) {
      return Result.failure(
        Error.create('E-CHANGE-PWD-BREACHED', 'This password has appeared in a data breach. Please choose another.')
      );
    }

    const newPasswordHash = await this.passwordHasher.hash(rawPassword);
    const changeRes = account.changePassword(newPasswordHash.value, new Date());
    if (changeRes.isFailure) {
      return changeRes;
    }

    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
