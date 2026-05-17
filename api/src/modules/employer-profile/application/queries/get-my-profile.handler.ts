import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { EmployerProfileDto } from '../dtos';
import { EmployerProfileRepository } from '../repositories';
import { EmployerProfile } from '../../domain/employer-profile';

export class GetMyEmployerProfileQuery {
  constructor(public readonly userId: string) {}
}

@QueryHandler(GetMyEmployerProfileQuery)
export class GetMyEmployerProfileHandler implements IQueryHandler<GetMyEmployerProfileQuery, EmployerProfileDto | null> {
  constructor(@Inject('EmployerProfileRepository') private readonly repository: EmployerProfileRepository) {}

  async execute(query: GetMyEmployerProfileQuery): Promise<EmployerProfileDto | null> {
    const profile = await this.repository.getByUserId(query.userId);
    if (!profile) return null;

    return this.mapToDto(profile);
  }

  private mapToDto(profile: EmployerProfile): EmployerProfileDto {
    return {
      id: profile.id.value,
      userId: profile.userId,
      status: profile.status,
      companyName: profile.companyName.value,
      email: profile.email.value,
      mobile: profile.mobile.value,
      companyIdentifier: profile.companyIdentifier.value,
      website: profile.website?.value ?? null,
      industry: profile.industry,
      companySize: profile.companySize?.value ?? null,
      address: profile.address,
      description: profile.description?.value ?? null,
      logoUrl: profile.logo?.storageKey ?? null, // Simplification: using key as URL
      completeness: {
        level1Complete: profile.completeness.level1Complete,
        level2Complete: profile.completeness.level2Complete,
      },
      verification: {
        outcome: profile.verification.outcome,
        method: profile.verification.method,
        lastAttemptUtc: profile.verification.lastAttemptUtc?.toISOString() ?? null,
      }
    };
  }
}
