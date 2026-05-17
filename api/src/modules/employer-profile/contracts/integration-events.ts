import { IntegrationEvent } from '@building-blocks/domain';

export class EmployerRegisteredIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly employerProfileId: string,
    public readonly userId: string,
    public readonly companyName: string
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class EmployerProfileUpdatedIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly employerProfileId: string,
    public readonly changedFields: string[]
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class EmployerVerificationRequestedIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly employerProfileId: string,
    public readonly registryRef: string | null
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class EmployerVerifiedIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly employerProfileId: string,
    public readonly verifiedAt: Date,
    public readonly evidenceRef: string
  ) {
    super(eventId, occurredOnUtc);
  }
}
