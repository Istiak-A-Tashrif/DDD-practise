import { 
  EmployerRegisteredDomainEvent, 
  EmployerProfileUpdatedDomainEvent, 
  EmployerVerificationRequestedDomainEvent, 
  EmployerVerifiedDomainEvent,
  EmployerVerificationRejectedDomainEvent
} from '../../domain/events/employer-profile-events';
import { 
  EmployerRegisteredIntegrationEvent, 
  EmployerProfileUpdatedIntegrationEvent, 
  EmployerVerificationRequestedIntegrationEvent, 
  EmployerVerifiedIntegrationEvent
} from '../../contracts/integration-events';
import { v4 as uuidv4 } from 'uuid';

export class IntegrationEventMapper {
  public static map(domainEvent: any): any {
    const eventId = uuidv4();
    const occurredOn = domainEvent.occurredOnUtc || new Date();

    if (domainEvent instanceof EmployerRegisteredDomainEvent) {
      return new EmployerRegisteredIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.employerProfileId,
        domainEvent.userId,
        domainEvent.companyName
      );
    }

    if (domainEvent instanceof EmployerProfileUpdatedDomainEvent) {
      return new EmployerProfileUpdatedIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.employerProfileId,
        domainEvent.changedFields
      );
    }

    if (domainEvent instanceof EmployerVerificationRequestedDomainEvent) {
      return new EmployerVerificationRequestedIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.employerProfileId,
        domainEvent.registryRef
      );
    }

    if (domainEvent instanceof EmployerVerifiedDomainEvent) {
      return new EmployerVerifiedIntegrationEvent(
        eventId,
        occurredOn,
        domainEvent.employerProfileId,
        domainEvent.verifiedAt,
        domainEvent.evidenceRef
      );
    }

    return null; // Or return as-is if no integration event mapping exists
  }
}
