import { Injectable } from '@nestjs/common';
import { IJobSeekerProfileRepository } from '../../application/ports/repositories.port';
import { JobSeekerProfile } from '../../domain/aggregates/job-seeker-profile.aggregate';

@Injectable()
export class JobSeekerProfileRepository implements IJobSeekerProfileRepository {
  private readonly profiles: Map<string, JobSeekerProfile> = new Map();

  async getById(id: string): Promise<JobSeekerProfile | null> {
    return this.profiles.get(id) || null;
  }

  async getByUserId(userId: string): Promise<JobSeekerProfile | null> {
    const profile = Array.from(this.profiles.values()).find(p => p.userId === userId);
    return profile || null;
  }

  async getBySlug(slug: string): Promise<JobSeekerProfile | null> {
    const profile = Array.from(this.profiles.values()).find(p => p.publicSharing?.slug === slug);
    return profile || null;
  }

  async add(profile: JobSeekerProfile): Promise<void> {
    this.profiles.set(profile.id, profile);
  }

  async update(profile: JobSeekerProfile): Promise<void> {
    this.profiles.set(profile.id, profile);
  }

  async isSlugTaken(slug: string): Promise<boolean> {
    return Array.from(this.profiles.values()).some(p => p.publicSharing?.slug === slug);
  }
}
