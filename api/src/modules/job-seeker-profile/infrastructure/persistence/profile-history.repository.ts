import { Injectable } from '@nestjs/common';
import { IProfileHistoryRepository } from '../../application/ports/repositories.port';
import { ProfileHistory } from '../../domain/aggregates/profile-history.aggregate';

@Injectable()
export class InMemoryProfileHistoryRepository implements IProfileHistoryRepository {
  private readonly histories = new Map<string, ProfileHistory>();

  async getByProfileId(profileId: string): Promise<ProfileHistory | null> {
    return [...this.histories.values()].find((h) => h.jobSeekerProfileId === profileId) ?? null;
  }

  async add(history: ProfileHistory): Promise<void> {
    this.histories.set(history.id, history);
  }

  async update(history: ProfileHistory): Promise<void> {
    this.histories.set(history.id, history);
  }
}
