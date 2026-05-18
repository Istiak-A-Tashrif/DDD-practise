export interface JobSeekerProfileSummaryDto {
  jobSeekerProfileId: string;
  userId: string;
  fullName: string;
  status: string;
  completenessPercentage: number;
  visibility: string;
  identityVerified: boolean;
}

export interface CompletenessDto {
  percentage: number;
  missingSections: string[];
}

export interface ResumeParseStatusDto {
  status: string;
  parsedFields?: any; // To be typed precisely
  flags?: any;
}

export interface PublicProfileDto {
  slug: string;
  fullName: string;
  // Other non-PII fields...
}

export interface JobSeekerProfileDto {
  id: string;
  status: string;
  fullName: string;
  email: string;
  completenessPercentage: number;
  missingSections: string[];
  isLevel2Complete: boolean;
}
