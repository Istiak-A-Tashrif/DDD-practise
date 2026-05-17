import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ReactivateAccountCommand } from './reactivate-account.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { UserAccountRepository, UnitOfWork } from '../repositories';
import { UserAccountId } from '../../domain';

@CommandHandler(ReactivateAccountCommand)
export class ReactivateAccountHandler implements ICommandHandler<ReactivateAccountCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async execute(command: ReactivateAccountCommand): Promise<Result> {
    const userIdRes = UserAccountId.create(command.userId);
    if (userIdRes.isFailure) return Result.failure(userIdRes.error!);

    const account = await this.accountRepo.getById(userIdRes.value);
    if (!account) {
      return Result.failure(Error.create('E-NOT-FOUND', 'User account not found'));
    }

    const reactivateRes = account.reactivateAfterDeactivation(new Date(), command.isAdminReactivation);
    if (reactivateRes.isFailure) {
      return reactivateRes;
    }

    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
