import { Injectable, Inject } from '@nestjs/common';
import { EmployerProfilePublicApi, EmployerProfileSummaryDto } from '../../contracts/api/public-api';
import { EmployerProfileRepository } from '../../application/repositories';
import { EmployerProfileStatus } from '../../domain/services';

@Injectable()
export class EmployerProfilePublicApiImpl extends EmployerProfilePublicApi {
  constructor(@Inject('EmployerProfileRepository') private readonly repository: EmployerProfileRepository) {
    super();
  }

  async isVerified(employerUserId: string): Promise<boolean> {
    const profile = await this.repository.getByUserId(employerUserId);
    return profile?.status === EmployerProfileStatus.Verified;
  }

  async getSummary(employerUserId: string): Promise<EmployerProfileSummaryDto | null> {
    const profile = await this.repository.getByUserId(employerUserId);
    if (!profile) return null;

    return {
      employerProfileId: profile.id.value,
      userId: profile.userId,
      companyName: profile.companyName.value,
      status: profile.status,
      isVerified: profile.status === EmployerProfileStatus.Verified,
      logoStorageKey: profile.logo?.storageKey ?? null,
      industry: profile.industry
    };
  }
}
