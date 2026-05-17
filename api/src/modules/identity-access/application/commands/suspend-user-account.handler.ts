import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { SuspendUserAccountCommand } from './suspend-user-account.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  AdminActionLogRepository, 
  UnitOfWork 
} from '../repositories';
import { UserAccountId, AdminActionLog } from '../../domain';
import { AdminActionType } from '../../domain/enums';

@CommandHandler(SuspendUserAccountCommand)
export class SuspendUserAccountHandler implements ICommandHandler<SuspendUserAccountCommand, Result> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('AdminActionLogRepository') private readonly auditRepo: AdminActionLogRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async execute(command: SuspendUserAccountCommand): Promise<Result> {
    const userIdRes = UserAccountId.create(command.userId);
    if (userIdRes.isFailure) return Result.failure(userIdRes.error!);

    const account = await this.accountRepo.getById(userIdRes.value);
    if (!account) {
      return Result.failure(Error.create('E-NOT-FOUND', 'User account not found'));
    }

    const suspendRes = account.suspend(command.reason, command.adminId, new Date());
    if (suspendRes.isFailure) {
      return suspendRes;
    }

    // Record the mandatory audit trail
    const auditLog = AdminActionLog.record(
      command.adminId,
      AdminActionType.Suspended,
      account.id.value,
      JSON.stringify({ reason: command.reason })
    );

    await this.accountRepo.update(account);
    await this.auditRepo.add(auditLog);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
