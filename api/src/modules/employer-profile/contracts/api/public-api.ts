export interface EmployerProfileSummaryDto {
  employerProfileId: string;
  userId: string;
  companyName: string;
  status: string;
  isVerified: boolean;
  logoStorageKey: string | null;
  industry: string | null;
}

export abstract class EmployerProfilePublicApi {
  abstract isVerified(employerUserId: string): Promise<boolean>;
  abstract getSummary(employerUserId: string): Promise<EmployerProfileSummaryDto | null>;
}
