import { JobSeekerProfile } from '../../domain/aggregates/job-seeker-profile.aggregate';
import { Resume } from '../../domain/aggregates/resume.aggregate';
import { ProfileHistory } from '../../domain/aggregates/profile-history.aggregate';

export interface IJobSeekerProfileRepository {
  getById(id: string): Promise<JobSeekerProfile | null>;
  getByUserId(userId: string): Promise<JobSeekerProfile | null>;
  getBySlug(slug: string): Promise<JobSeekerProfile | null>;
  add(profile: JobSeekerProfile): Promise<void>;
  update(profile: JobSeekerProfile): Promise<void>;
  isSlugTaken(slug: string): Promise<boolean>;
}

export interface IResumeRepository {
  getById(id: string): Promise<Resume | null>;
  getActiveByProfileId(profileId: string): Promise<Resume | null>;
  add(resume: Resume): Promise<void>;
  update(resume: Resume): Promise<void>;
}

export interface IProfileHistoryRepository {
  getByProfileId(profileId: string): Promise<ProfileHistory | null>;
  add(history: ProfileHistory): Promise<void>;
  update(history: ProfileHistory): Promise<void>;
}

export interface IUnitOfWork {
  saveChanges(): Promise<void>;
}
