import { IntegrationEvent } from '@building-blocks/domain';
import { v4 as uuidv4 } from 'uuid';

export class JobSeekerRegisteredIntegrationEvent extends IntegrationEvent {
  constructor(public readonly jobSeekerProfileId: string, public readonly userId: string, occurredOnUtc: Date) {
    super(uuidv4(), occurredOnUtc);
  }
}

export class ProfileLevel2CompletedIntegrationEvent extends IntegrationEvent {
  constructor(public readonly jobSeekerProfileId: string, public readonly completenessPercentage: number, occurredOnUtc: Date) {
    super(uuidv4(), occurredOnUtc);
  }
}

export class ResumeUploadedIntegrationEvent extends IntegrationEvent {
  constructor(public readonly jobSeekerProfileId: string, public readonly resumeId: string, public readonly mimeType: string, occurredOnUtc: Date) {
    super(uuidv4(), occurredOnUtc);
  }
}

export class ResumeParsedIntegrationEvent extends IntegrationEvent {
  constructor(
    public readonly jobSeekerProfileId: string,
    public readonly resumeId: string,
    public readonly skills: any[],
    public readonly education: any[],
    public readonly experience: any[],
    occurredOnUtc: Date
  ) {
    super(uuidv4(), occurredOnUtc);
  }
}

export class ProfileSkillsUpdatedIntegrationEvent extends IntegrationEvent {
  constructor(
    public readonly jobSeekerProfileId: string,
    public readonly addedSkills: string[],
    public readonly removedSkills: string[],
    occurredOnUtc: Date
  ) {
    super(uuidv4(), occurredOnUtc);
  }
}

export class ProfileVisibilityChangedIntegrationEvent extends IntegrationEvent {
  constructor(public readonly jobSeekerProfileId: string, public readonly visibility: string, occurredOnUtc: Date) {
    super(uuidv4(), occurredOnUtc);
  }
}

export class SupplementaryDocumentUploadedIntegrationEvent extends IntegrationEvent {
  constructor(public readonly jobSeekerProfileId: string, public readonly supplementaryDocumentId: string, public readonly kind: string, occurredOnUtc: Date) {
    super(uuidv4(), occurredOnUtc);
  }
}

export class ProfileCompletenessChangedIntegrationEvent extends IntegrationEvent {
  constructor(public readonly jobSeekerProfileId: string, public readonly score: number, occurredOnUtc: Date) {
    super(uuidv4(), occurredOnUtc);
  }
}
