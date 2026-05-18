import { Injectable, Inject } from '@nestjs/common';
import { UserAccountRepository, UnitOfWork } from '../../application/repositories';
import { UserAccountId } from '../../domain';

@Injectable()
export class GovernmentIdentityVerifiedInboxHandler {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async handle(userId: string, registry: string): Promise<void> {
    const idRes = UserAccountId.create(userId);
    if (idRes.isFailure) return;
    const account = await this.accountRepo.getById(idRes.value);
    if (!account) return;
    account.applyGovernmentIdentityVerified(registry);
    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();
  }
}
