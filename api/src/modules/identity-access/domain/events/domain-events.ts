import { DomainEvent } from '@building-blocks/domain';
import { UserAccountId } from '../value-objects/user-account-id';

export class MfaEnabledEvent implements DomainEvent {
  public readonly occurredOnUtc: Date;
  constructor(public readonly userId: UserAccountId, public readonly method: string) {
    this.occurredOnUtc = new Date();
  }
}

export class MfaDisabledEvent implements DomainEvent {
  public readonly occurredOnUtc: Date;
  constructor(public readonly userId: UserAccountId) {
    this.occurredOnUtc = new Date();
  }
}

export class BackupCodeRedeemedEvent implements DomainEvent {
  public readonly occurredOnUtc: Date;
  constructor(public readonly userId: UserAccountId, public readonly codeHash: string) {
    this.occurredOnUtc = new Date();
  }
}

export class SessionRevokedEvent implements DomainEvent {
  public readonly occurredOnUtc: Date;
  constructor(public readonly userId: UserAccountId, public readonly sessionId: string) {
    this.occurredOnUtc = new Date();
  }
}

export class AccountUnlockedEvent implements DomainEvent {
  public readonly occurredOnUtc: Date;
  constructor(public readonly userId: UserAccountId) {
    this.occurredOnUtc = new Date();
  }
}

export class IdentityVerificationAppliedEvent implements DomainEvent {
  public readonly occurredOnUtc: Date;
  constructor(public readonly userId: UserAccountId, public readonly registry: string) {
    this.occurredOnUtc = new Date();
  }
}

export class OtpIssuedEvent implements DomainEvent {
  public readonly occurredOnUtc: Date;
  constructor(
    public readonly challengeId: string,
    public readonly userId: UserAccountId,
    public readonly purpose: string,
    public readonly codeHash: string
  ) {
    this.occurredOnUtc = new Date();
  }
}

export class OtpVerifiedEvent implements DomainEvent {
  public readonly occurredOnUtc: Date;
  constructor(public readonly challengeId: string, public readonly userId: UserAccountId) {
    this.occurredOnUtc = new Date();
  }
}
