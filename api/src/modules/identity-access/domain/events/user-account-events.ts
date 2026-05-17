import { DomainEvent } from '@building-blocks/domain';

export class UserRegisteredDomainEvent implements DomainEvent {
  constructor(
    public readonly userId: string,
    public readonly role: string,
    public readonly email: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class UserAccountActivatedDomainEvent implements DomainEvent {
  constructor(
    public readonly userId: string,
    public readonly activatedAt: Date,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class UserAccountSuspendedDomainEvent implements DomainEvent {
  constructor(
    public readonly userId: string,
    public readonly reason: string,
    public readonly byAdminId: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class UserAccountReinstatedDomainEvent implements DomainEvent {
  constructor(
    public readonly userId: string,
    public readonly byAdminId: string | null,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class AccountDeactivatedDomainEvent implements DomainEvent {
  constructor(
    public readonly userId: string,
    public readonly deactivatedAt: Date,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class UserLoggedInDomainEvent implements DomainEvent {
  constructor(
    public readonly userId: string,
    public readonly sessionId: string,
    public readonly channel: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class UserLoginFailedDomainEvent implements DomainEvent {
  constructor(
    public readonly identifier: string,
    public readonly reason: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class PasswordResetDomainEvent implements DomainEvent {
  constructor(
    public readonly userId: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}

export class RoleAssignedDomainEvent implements DomainEvent {
  constructor(
    public readonly userId: string,
    public readonly role: string,
    public readonly byAdminId: string,
    public readonly occurredOnUtc: Date = new Date()
  ) {}
}
