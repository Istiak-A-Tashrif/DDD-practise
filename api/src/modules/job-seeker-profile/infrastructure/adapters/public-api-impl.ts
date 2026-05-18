import { Injectable, Inject } from '@nestjs/common';
import { JobSeekerProfilePublicApi } from '../../contracts/job-seeker-profile-public-api';
import { JobSeekerProfileSummaryDto } from '../../application/dtos/job-seeker-profile.dto';
import { IJobSeekerProfileRepository } from '../../application/ports/repositories.port';

@Injectable()
export class JobSeekerProfilePublicApiImpl extends JobSeekerProfilePublicApi {
  constructor(
    @Inject('IJobSeekerProfileRepository') private readonly repo: IJobSeekerProfileRepository
  ) {
    super();
  }

  async isLevel2Complete(jobSeekerProfileId: string): Promise<boolean> {
    const profile = await this.repo.getById(jobSeekerProfileId);
    return profile?.isLevel2Complete ?? false;
  }

  async getSummary(jobSeekerProfileId: string): Promise<JobSeekerProfileSummaryDto | null> {
    const profile = await this.repo.getById(jobSeekerProfileId);
    if (!profile) return null;
    return {
      jobSeekerProfileId: profile.id,
      userId: profile.userId,
      fullName: `${profile.name.first} ${profile.name.last}`,
      status: profile.status,
      completenessPercentage: profile.completeness.percentage,
      visibility: profile.visibility.level,
      identityVerified: profile.verification.identityVerified,
    };
  }
}
