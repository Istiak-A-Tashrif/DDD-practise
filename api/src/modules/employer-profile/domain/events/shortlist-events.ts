import { DomainEvent } from '@building-blocks/domain';

export class CandidateSavedToTalentPoolDomainEvent implements DomainEvent {
  constructor(
    public readonly shortlistId: string,
    public readonly candidateUserId: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class CandidateRemovedFromTalentPoolDomainEvent implements DomainEvent {
  constructor(public readonly occurredOnUtc: Date = new Date()) {}
}

export class ShortlistDeletedDomainEvent implements DomainEvent {
  constructor(public readonly occurredOnUtc: Date = new Date()) {}
}
