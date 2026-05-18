import { Injectable, Inject } from '@nestjs/common';
import { IJobSeekerProfileRepository, IUnitOfWork } from '../../application/ports/repositories.port';

@Injectable()
export class UserAccountActivatedInboxHandler {
  constructor(
    @Inject('IJobSeekerProfileRepository') private readonly profileRepo: IJobSeekerProfileRepository,
    @Inject('IUnitOfWork') private readonly uow: IUnitOfWork
  ) {}

  async handle(userId: string): Promise<void> {
    const profile = await this.profileRepo.getByUserId(userId);
    if (!profile) return;
    const result = profile.activate();
    if (result.isFailure) return;
    await this.profileRepo.update(profile);
    await this.uow.saveChanges();
  }
}
