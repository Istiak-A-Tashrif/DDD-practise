import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RevokeTokenCommand } from './revoke-token.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  UnitOfWork 
} from '../repositories';
import { UserAccountId } from '../../domain';

@CommandHandler(RevokeTokenCommand)
export class RevokeTokenHandler implements ICommandHandler<RevokeTokenCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async execute(command: RevokeTokenCommand): Promise<Result> {
    const userIdRes = UserAccountId.create(command.userId);
    if (userIdRes.isFailure) return Result.failure(userIdRes.error!);

    const account = await this.accountRepo.getById(userIdRes.value);
    if (!account) {
      return Result.failure(Error.create('E-NOT-FOUND', 'User account not found'));
    }

    account.revokeSession(command.sessionId, new Date());

    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
