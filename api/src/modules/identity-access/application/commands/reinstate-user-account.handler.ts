import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ReinstateUserAccountCommand } from './reinstate-user-account.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  AdminActionLogRepository, 
  UnitOfWork 
} from '../repositories';
import { UserAccountId, AdminActionLog } from '../../domain';
import { AdminActionType } from '../../domain/enums';

@CommandHandler(ReinstateUserAccountCommand)
export class ReinstateUserAccountHandler implements ICommandHandler<ReinstateUserAccountCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('AdminActionLogRepository') private readonly auditRepo: AdminActionLogRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async execute(command: ReinstateUserAccountCommand): Promise<Result> {
    const userIdRes = UserAccountId.create(command.userId);
    if (userIdRes.isFailure) return Result.failure(userIdRes.error!);

    const account = await this.accountRepo.getById(userIdRes.value);
    if (!account) {
      return Result.failure(Error.create('E-NOT-FOUND', 'User account not found'));
    }

    const reinstateRes = account.reinstate(command.adminId, new Date());
    if (reinstateRes.isFailure) {
      return reinstateRes;
    }

    const auditLog = AdminActionLog.record(
      command.adminId,
      AdminActionType.Reinstated,
      account.id.value,
      "{}"
    );

    await this.accountRepo.update(account);
    await this.auditRepo.add(auditLog);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
