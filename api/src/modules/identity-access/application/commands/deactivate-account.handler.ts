import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeactivateAccountCommand } from './deactivate-account.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { UserAccountRepository, UnitOfWork } from '../repositories';
import { UserAccountId } from '../../domain';

@CommandHandler(DeactivateAccountCommand)
export class DeactivateAccountHandler implements ICommandHandler<DeactivateAccountCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async execute(command: DeactivateAccountCommand): Promise<Result> {
    const userIdRes = UserAccountId.create(command.userId);
    if (userIdRes.isFailure) return Result.failure(userIdRes.error!);

    const account = await this.accountRepo.getById(userIdRes.value);
    if (!account) {
      return Result.failure(Error.create('E-NOT-FOUND', 'User account not found'));
    }

    const deactivateRes = account.deactivate(new Date());
    if (deactivateRes.isFailure) {
      return deactivateRes;
    }

    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
