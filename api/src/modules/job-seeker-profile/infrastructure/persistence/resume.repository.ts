import { Injectable } from '@nestjs/common';
import { IResumeRepository } from '../../application/ports/repositories.port';
import { Resume } from '../../domain/aggregates/resume.aggregate';

@Injectable()
export class InMemoryResumeRepository implements IResumeRepository {
  private readonly resumes = new Map<string, Resume>();

  async getById(id: string): Promise<Resume | null> {
    return this.resumes.get(id) ?? null;
  }

  async getActiveByProfileId(profileId: string): Promise<Resume | null> {
    return (
      [...this.resumes.values()].find(
        (r) => r.jobSeekerProfileId === profileId && !r.isSuperseded
      ) ?? null
    );
  }

  async add(resume: Resume): Promise<void> {
    this.resumes.set(resume.id, resume);
  }

  async update(resume: Resume): Promise<void> {
    this.resumes.set(resume.id, resume);
  }
}
