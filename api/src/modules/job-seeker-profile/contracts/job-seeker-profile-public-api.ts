import { JobSeekerProfileSummaryDto } from '../application/dtos/job-seeker-profile.dto';

export abstract class JobSeekerProfilePublicApi {
  abstract isLevel2Complete(jobSeekerProfileId: string): Promise<boolean>;
  abstract getSummary(jobSeekerProfileId: string): Promise<JobSeekerProfileSummaryDto | null>;
}

export const JobSeekerProfilePublicApiToken = Symbol('JobSeekerProfilePublicApi');
