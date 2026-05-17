import { DomainEvent } from '@building-blocks/domain';

export class EmployerProfileActivatedDomainEvent implements DomainEvent {
  constructor(public readonly occurredOnUtc: Date = new Date()) {}
}

export class SupplementaryDocumentAddedDomainEvent implements DomainEvent {
  constructor(public readonly occurredOnUtc: Date = new Date()) {}
}

export class SupplementaryDocumentRemovedDomainEvent implements DomainEvent {
  constructor(public readonly occurredOnUtc: Date = new Date()) {}
}

export class EmployerProfileSuspendedDomainEvent implements DomainEvent {
  constructor(public readonly occurredOnUtc: Date = new Date()) {}
}

export class EmployerProfileReinstatedDomainEvent implements DomainEvent {
  constructor(public readonly occurredOnUtc: Date = new Date()) {}
}

export class EmployerProfileDeactivatedDomainEvent implements DomainEvent {
  constructor(public readonly occurredOnUtc: Date = new Date()) {}
}

export class EmployerRegisteredDomainEvent implements DomainEvent {
  constructor(
    public readonly employerProfileId: string,
    public readonly userId: string,
    public readonly companyName: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class EmployerProfileUpdatedDomainEvent implements DomainEvent {
  constructor(
    public readonly employerProfileId: string,
    public readonly changedFields: string[],
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class EmployerVerificationRequestedDomainEvent implements DomainEvent {
  constructor(
    public readonly employerProfileId: string,
    public readonly registryRef: string | null,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class EmployerVerifiedDomainEvent implements DomainEvent {
  constructor(
    public readonly employerProfileId: string,
    public readonly verifiedAt: Date,
    public readonly evidenceRef: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class EmployerVerificationRejectedDomainEvent implements DomainEvent {
  constructor(
    public readonly employerProfileId: string,
    public readonly reason: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class EmployerManualVerificationRequiredDomainEvent implements DomainEvent {
  constructor(
    public readonly employerProfileId: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}
