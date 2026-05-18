import { Inject } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { IJobSeekerProfileRepository, IResumeRepository, IProfileHistoryRepository } from '../../ports/repositories.port';
import {
  JobSeekerProfileDto,
  CompletenessDto,
  ResumeParseStatusDto,
  PublicProfileDto,
} from '../../dtos/job-seeker-profile.dto';

export class GetMyProfileQuery {
  constructor(public readonly userId: string) {}
}

@QueryHandler(GetMyProfileQuery)
export class GetMyProfileHandler implements IQueryHandler<GetMyProfileQuery, JobSeekerProfileDto | null> {
  constructor(@Inject('IJobSeekerProfileRepository') private readonly repo: IJobSeekerProfileRepository) {}

  async execute(query: GetMyProfileQuery): Promise<JobSeekerProfileDto | null> {
    const profile = await this.repo.getByUserId(query.userId);
    if (!profile) return null;
    return {
      id: profile.id,
      status: profile.status,
      fullName: `${profile.name.first} ${profile.name.last}`,
      email: profile.email.value,
      completenessPercentage: profile.completeness.percentage,
      missingSections: profile.completeness.missingSections,
      isLevel2Complete: profile.isLevel2Complete,
    };
  }
}

export class GetProfileCompletenessQuery {
  constructor(public readonly userId: string) {}
}

@QueryHandler(GetProfileCompletenessQuery)
export class GetProfileCompletenessHandler implements IQueryHandler<GetProfileCompletenessQuery, CompletenessDto | null> {
  constructor(@Inject('IJobSeekerProfileRepository') private readonly repo: IJobSeekerProfileRepository) {}

  async execute(query: GetProfileCompletenessQuery): Promise<CompletenessDto | null> {
    const profile = await this.repo.getByUserId(query.userId);
    if (!profile) return null;
    return {
      percentage: profile.completeness.percentage,
      missingSections: profile.completeness.missingSections,
    };
  }
}

export class GetResumeParseStatusQuery {
  constructor(public readonly userId: string) {}
}

@QueryHandler(GetResumeParseStatusQuery)
export class GetResumeParseStatusHandler implements IQueryHandler<GetResumeParseStatusQuery, ResumeParseStatusDto | null> {
  constructor(
    @Inject('IJobSeekerProfileRepository') private readonly profileRepo: IJobSeekerProfileRepository,
    @Inject('IResumeRepository') private readonly resumeRepo: IResumeRepository
  ) {}

  async execute(query: GetResumeParseStatusQuery): Promise<ResumeParseStatusDto | null> {
    const profile = await this.profileRepo.getByUserId(query.userId);
    if (!profile) return null;
    const resume = await this.resumeRepo.getActiveByProfileId(profile.id);
    if (!resume) return { status: 'None' };
    return { status: resume.parseStatus, parsedFields: resume.parsedData, flags: {} };
  }
}

export class GetPublicProfileQuery {
  constructor(public readonly slug: string) {}
}

@QueryHandler(GetPublicProfileQuery)
export class GetPublicProfileHandler implements IQueryHandler<GetPublicProfileQuery, PublicProfileDto | null> {
  constructor(@Inject('IJobSeekerProfileRepository') private readonly repo: IJobSeekerProfileRepository) {}

  async execute(query: GetPublicProfileQuery): Promise<PublicProfileDto | null> {
    const profile = await this.repo.getBySlug(query.slug);
    if (!profile || !profile.publicSharing.enabled || profile.status !== 'Active') return null;
    return {
      slug: profile.publicSharing.slug!,
      fullName: `${profile.name.first} ${profile.name.last}`,
    };
  }
}

export class GetEditHistoryQuery {
  constructor(public readonly userId: string) {}
}

@QueryHandler(GetEditHistoryQuery)
export class GetEditHistoryHandler implements IQueryHandler<GetEditHistoryQuery, any[]> {
  constructor(
    @Inject('IJobSeekerProfileRepository') private readonly profileRepo: IJobSeekerProfileRepository,
    @Inject('IProfileHistoryRepository') private readonly historyRepo: IProfileHistoryRepository
  ) {}

  async execute(query: GetEditHistoryQuery): Promise<any[]> {
    const profile = await this.profileRepo.getByUserId(query.userId);
    if (!profile) return [];
    const history = await this.historyRepo.getByProfileId(profile.id);
    return history?.versions ?? [];
  }
}
