import { IntegrationEvent } from '@building-blocks/domain';

export class UserRegisteredIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly UserId: string,
    public readonly Role: string,
    public readonly Email: string,
    public readonly CreatedAt: Date
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class UserAccountActivatedIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly UserId: string,
    public readonly ActivatedAt: Date
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class UserAccountSuspendedIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly UserId: string,
    public readonly Reason: string,
    public readonly By: string,
    public readonly At: Date
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class UserAccountReinstatedIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly UserId: string,
    public readonly By: string | null,
    public readonly At: Date
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class AccountDeactivatedIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly UserId: string,
    public readonly DeactivatedAt: Date
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class UserLoggedInIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly UserId: string,
    public readonly SessionId: string,
    public readonly Channel: string,
    public readonly At: Date
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class UserLoginFailedIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly Identifier: string,
    public readonly Reason: string,
    public readonly At: Date
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class PasswordResetIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly UserId: string,
    public readonly At: Date
  ) {
    super(eventId, occurredOnUtc);
  }
}

export class RoleAssignedIntegrationEvent extends IntegrationEvent {
  constructor(
    eventId: string,
    occurredOnUtc: Date,
    public readonly UserId: string,
    public readonly Role: string,
    public readonly By: string,
    public readonly At: Date
  ) {
    super(eventId, occurredOnUtc);
  }
}
