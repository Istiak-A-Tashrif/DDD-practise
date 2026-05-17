export interface EmployerProfileDto {
  id: string;
  userId: string;
  status: string;
  companyName: string;
  email: string;
  mobile: string;
  companyIdentifier: string;
  website: string | null;
  industry: string | null;
  companySize: string | null;
  address: any | null;
  description: string | null;
  logoUrl: string | null;
  completeness: {
    level1Complete: boolean;
    level2Complete: boolean;
  };
  verification: {
    outcome: string;
    method: string;
    lastAttemptUtc: string | null;
  };
}

export interface VerificationStatusDto {
  status: string;
  outcome: string;
  rejectionReason: string | null;
  nextSteps: string;
}

export interface ShortlistDto {
  id: string;
  name: string;
  memberCount: number;
}
