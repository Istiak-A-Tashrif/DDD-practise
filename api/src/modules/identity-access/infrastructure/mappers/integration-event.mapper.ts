import { 
  UserRegisteredDomainEvent, 
  UserAccountActivatedDomainEvent, 
  UserAccountSuspendedDomainEvent, 
  UserAccountReinstatedDomainEvent, 
  AccountDeactivatedDomainEvent, 
  UserLoggedInDomainEvent, 
  UserLoginFailedDomainEvent, 
  PasswordResetDomainEvent, 
  RoleAssignedDomainEvent
} from '../../domain/events/user-account-events';
import { 
  UserRegisteredIntegrationEvent, 
  UserAccountActivatedIntegrationEvent, 
  UserAccountSuspendedIntegrationEvent, 
  UserAccountReinstatedIntegrationEvent, 
  AccountDeactivatedIntegrationEvent, 
  UserLoggedInIntegrationEvent, 
  UserLoginFailedIntegrationEvent, 
  PasswordResetIntegrationEvent, 
  RoleAssignedIntegrationEvent
} from '../../contracts/integration-events';
import { v4 as uuidv4 } from 'uuid';

export class IntegrationEventMapper {
  public static map(domainEvent: any): any {
    const eventId = uuidv4();
    const occurredOn = domainEvent.occurredOnUtc || new Date();

    if (domainEvent instanceof UserRegisteredDomainEvent) {
      return new UserRegisteredIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.userId,
        domainEvent.role,
        domainEvent.email,
        occurredOn
      );
    }

    if (domainEvent instanceof UserAccountActivatedDomainEvent) {
      return new UserAccountActivatedIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.userId,
        domainEvent.activatedAt
      );
    }

    if (domainEvent instanceof UserAccountSuspendedDomainEvent) {
      return new UserAccountSuspendedIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.userId,
        domainEvent.reason,
        domainEvent.byAdminId,
        occurredOn
      );
    }

    if (domainEvent instanceof UserAccountReinstatedDomainEvent) {
      return new UserAccountReinstatedIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.userId,
        domainEvent.byAdminId,
        occurredOn
      );
    }

    if (domainEvent instanceof AccountDeactivatedDomainEvent) {
      return new AccountDeactivatedIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.userId,
        domainEvent.deactivatedAt
      );
    }

    if (domainEvent instanceof UserLoggedInDomainEvent) {
      return new UserLoggedInIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.userId,
        domainEvent.sessionId,
        domainEvent.channel,
        occurredOn
      );
    }

    if (domainEvent instanceof UserLoginFailedDomainEvent) {
      return new UserLoginFailedIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.identifier,
        domainEvent.reason,
        occurredOn
      );
    }

    if (domainEvent instanceof PasswordResetDomainEvent) {
      return new PasswordResetIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.userId,
        occurredOn
      );
    }

    if (domainEvent instanceof RoleAssignedDomainEvent) {
      return new RoleAssignedIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.userId,
        domainEvent.role,
        domainEvent.byAdminId,
        occurredOn
      );
    }

    return null;
  }
}
