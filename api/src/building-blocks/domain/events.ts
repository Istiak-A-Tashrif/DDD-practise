export interface DomainEvent {
  occurredOnUtc: Date;
}

export abstract class IntegrationEvent {
  public readonly eventId: string;
  public readonly occurredOnUtc: Date;

  constructor(eventId: string, occurredOnUtc: Date) {
    this.eventId = eventId;
    this.occurredOnUtc = occurredOnUtc;
  }
}
