import { DomainEvent } from '@building-blocks/domain';

export class ProfileActivated implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly profileId: string) { } }
export class ProfileDeactivated implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly profileId: string) { } }
export class ProfileReactivated implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly profileId: string) { } }
export class ProfileVerificationChanged implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly profileId: string) { } }
export class ResumeScanFailed implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly resumeId: string, public readonly reason: string) { } }
export class ResumeParseFailed implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly resumeId: string, public readonly reason: string) { } }
export class ResumeFieldsConfirmed implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly resumeId: string, public readonly fieldKeys: string[]) { } }
export class PublicSharingEnabled implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly profileId: string) { } }
export class PublicSharingDisabled implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly profileId: string) { } }
export class PublicSharingSlugRegenerated implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly profileId: string, public readonly newSlug: string) { } }
export class ProfileRestored implements DomainEvent { public readonly occurredOnUtc = new Date(); constructor(public readonly historyId: string, public readonly versionId: string) { } }
