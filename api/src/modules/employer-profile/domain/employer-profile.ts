import { AggregateRoot, Result, Error } from '@building-blocks/domain';
import { 
  EmployerProfileId, CompanyName, EmailAddress, MobileNumber, 
  CompanyIdentifier, WebsiteUrl, CompanySize, Address, 
  CompanyDescription, FileReference, VirusScanResult, 
  VerificationState, ProfileCompleteness, CompanyImageId,
  SupplementaryDocumentId, VerificationOutcome, VerificationMethod
} from './value-objects';
import { CompanyImage, SupplementaryDocument, DocumentKind } from './entities';
import { 
  EmployerProfileStatus, VerificationStateMachine, 
  EmployerProfileCompletenessService, UploadPolicyService 
} from './services';
import { 
  EmployerProfileActivatedDomainEvent, 
  EmployerProfileDeactivatedDomainEvent, 
  EmployerProfileReinstatedDomainEvent, 
  EmployerProfileSuspendedDomainEvent, 
  SupplementaryDocumentAddedDomainEvent, 
  SupplementaryDocumentRemovedDomainEvent,
  EmployerRegisteredDomainEvent,
  EmployerProfileUpdatedDomainEvent,
  EmployerVerificationRequestedDomainEvent,
  EmployerVerifiedDomainEvent,
  EmployerVerificationRejectedDomainEvent,
  EmployerManualVerificationRequiredDomainEvent
} from './events/employer-profile-events';

export class EmployerProfile extends AggregateRoot<EmployerProfileId> {
  private _status: EmployerProfileStatus;
  private _companyName: CompanyName;
  private _email: EmailAddress;
  private _mobile: MobileNumber;
  private _companyIdentifier: CompanyIdentifier;
  private _website: WebsiteUrl | null = null;
  private _industry: string | null = null;
  private _companySize: CompanySize | null = null;
  private _address: Address | null = null;
  private _description: CompanyDescription | null = null;
  private _logo: FileReference | null = null;
  private _images: CompanyImage[] = [];
  private _documents: SupplementaryDocument[] = [];
  private _verification: VerificationState;
  private _completeness: ProfileCompleteness;
  private _statusBeforeSuspend: EmployerProfileStatus | null = null;
  private _createdOnUtc: Date;
  private _updatedOnUtc: Date;

  private constructor(
    id: EmployerProfileId,
    public readonly userId: string,
    companyName: CompanyName,
    email: EmailAddress,
    mobile: MobileNumber,
    companyIdentifier: CompanyIdentifier,
    createdOnUtc: Date = new Date()
  ) {
    super(id);
    this._companyName = companyName;
    this._email = email;
    this._mobile = mobile;
    this._companyIdentifier = companyIdentifier;
    this._status = EmployerProfileStatus.PendingActivation;
    this._verification = VerificationState.notStarted();
    this._completeness = ProfileCompleteness.create(true, false).value;
    this._createdOnUtc = createdOnUtc;
    this._updatedOnUtc = createdOnUtc;
  }

  // Getters
  get status() { return this._status; }
  get companyName() { return this._companyName; }
  get email() { return this._email; }
  get mobile() { return this._mobile; }
  get companyIdentifier() { return this._companyIdentifier; }
  get website() { return this._website; }
  get industry() { return this._industry; }
  get companySize() { return this._companySize; }
  get address() { return this._address; }
  get description() { return this._description; }
  get logo() { return this._logo; }
  get images(): ReadonlyArray<CompanyImage> { return this._images; }
  get documents(): ReadonlyArray<SupplementaryDocument> { return this._documents; }
  get verification() { return this._verification; }
  get completeness() { return this._completeness; }
  get createdOnUtc() { return this._createdOnUtc; }
  get updatedOnUtc() { return this._updatedOnUtc; }

  public static register(
    userId: string,
    companyName: CompanyName,
    email: EmailAddress,
    mobile: MobileNumber,
    companyIdentifier: CompanyIdentifier
  ): EmployerProfile {
    const profile = new EmployerProfile(
      EmployerProfileId.generate(),
      userId,
      companyName,
      email,
      mobile,
      companyIdentifier
    );

    profile.raise(new EmployerRegisteredDomainEvent(
      profile.id.value,
      userId,
      companyName.value
    ));

    return profile;
  }

  public activate(): Result {
    const transitionResult = VerificationStateMachine.ensureTransitionAllowed(this._status, EmployerProfileStatus.PendingVerification);
    if (transitionResult.isFailure) return transitionResult;

    if (this._status === EmployerProfileStatus.PendingActivation) {
      this._status = EmployerProfileStatus.PendingVerification;
      this._updatedOnUtc = new Date();
      this.raise(new EmployerProfileActivatedDomainEvent(this._updatedOnUtc));
    }

    return Result.success();
  }

  public completeLevel2(
    website: WebsiteUrl,
    industry: string,
    companySize: CompanySize,
    address: Address,
    description: CompanyDescription
  ): Result {
    if (this._status === EmployerProfileStatus.PendingActivation) {
      return Result.failure(Error.create('INVALID_STATUS', 'Cannot complete level 2 before activation'));
    }

    this._website = website;
    this._industry = industry;
    this._companySize = companySize;
    this._address = address;
    this._description = description;
    
    this.updateCompleteness();
    this._updatedOnUtc = new Date();
    
    this.raise(new EmployerProfileUpdatedDomainEvent(
      this.id.value,
      ['website', 'industry', 'companySize', 'address', 'description']
    ));
    return Result.success();
  }

  public beginAutomaticVerification(): Result {
    if (!this._completeness.level2Complete) {
      return Result.failure(Error.create('INCOMPLETE_PROFILE', 'Level 2 information must be complete before verification'));
    }

    const transitionResult = VerificationStateMachine.ensureTransitionAllowed(this._status, EmployerProfileStatus.PendingVerification);
    if (transitionResult.isFailure) return transitionResult;

    this._verification = VerificationState.create(
      VerificationOutcome.AutoPending,
      VerificationMethod.Automatic,
      null,
      null,
      new Date()
    ).value;

    this._updatedOnUtc = new Date();
    this.raise(new EmployerVerificationRequestedDomainEvent(
      this.id.value,
      this._companyIdentifier.value
    ));
    return Result.success();
  }

  public recordAutomaticVerificationPassed(evidenceRef: string): Result {
    if (this._verification.outcome !== VerificationOutcome.AutoPending) {
      return Result.failure(Error.create('INVALID_STATE', 'Verification is not in AutoPending state'));
    }

    this._status = EmployerProfileStatus.Verified;
    this._verification = VerificationState.create(
      VerificationOutcome.AutoPassed,
      VerificationMethod.Automatic,
      evidenceRef,
      null,
      new Date()
    ).value;

    this._updatedOnUtc = new Date();
    this.raise(new EmployerVerifiedDomainEvent(
      this.id.value,
      this._updatedOnUtc,
      evidenceRef
    ));
    return Result.success();
  }

  public recordAutomaticVerificationFailed(): Result {
    if (this._verification.outcome !== VerificationOutcome.AutoPending) {
      return Result.failure(Error.create('INVALID_STATE', 'Verification is not in AutoPending state'));
    }

    this._status = EmployerProfileStatus.PendingManualVerification;
    this._verification = VerificationState.create(
      VerificationOutcome.AutoFailed,
      VerificationMethod.Automatic,
      null,
      null,
      new Date()
    ).value;

    this._updatedOnUtc = new Date();
    this.raise(new EmployerManualVerificationRequiredDomainEvent(
      this.id.value
    ));
    return Result.success();
  }

  public approveManualVerification(byAdminId: string, evidenceRef: string): Result {
    const transitionResult = VerificationStateMachine.ensureTransitionAllowed(this._status, EmployerProfileStatus.Verified);
    if (transitionResult.isFailure) return transitionResult;

    this._status = EmployerProfileStatus.Verified;
    this._verification = VerificationState.create(
      VerificationOutcome.ManualPassed,
      VerificationMethod.Manual,
      evidenceRef,
      null,
      new Date()
    ).value;

    this._updatedOnUtc = new Date();
    this.raise(new EmployerVerifiedDomainEvent(
      this.id.value,
      this._updatedOnUtc,
      evidenceRef
    ));
    return Result.success();
  }

  public rejectManualVerification(byAdminId: string, reason: string): Result {
    const transitionResult = VerificationStateMachine.ensureTransitionAllowed(this._status, EmployerProfileStatus.Rejected);
    if (transitionResult.isFailure) return transitionResult;

    this._status = EmployerProfileStatus.Rejected;
    this._verification = VerificationState.create(
      VerificationOutcome.ManualRejected,
      VerificationMethod.Manual,
      null,
      reason,
      new Date()
    ).value;

    this._updatedOnUtc = new Date();
    this.raise(new EmployerVerificationRejectedDomainEvent(
      this.id.value,
      reason
    ));
    return Result.success();
  }

  public setLogo(file: FileReference, scanResult: VirusScanResult): Result {
    const validation = UploadPolicyService.validateLogo(file, scanResult);
    if (validation.isFailure) return validation;

    this._logo = file;
    this._updatedOnUtc = new Date();
    this.raise(new EmployerProfileUpdatedDomainEvent(
      this.id.value,
      ['logo']
    ));
    return Result.success();
  }

  public addCompanyImage(file: FileReference, scanResult: VirusScanResult): Result {
    const validation = UploadPolicyService.validateCompanyImage(file, scanResult, this._images.length);
    if (validation.isFailure) return validation;

    const image = CompanyImage.create(CompanyImageId.generate(), file, scanResult, new Date());
    this._images.push(image);
    this._updatedOnUtc = new Date();
    this.raise(new EmployerProfileUpdatedDomainEvent(
      this.id.value,
      ['images']
    ));
    return Result.success();
  }

  public addSupplementaryDocument(file: FileReference, kind: DocumentKind, scanResult: VirusScanResult): Result {
    const validation = UploadPolicyService.validateSupplementaryDocument(file, scanResult, this._documents.length);
    if (validation.isFailure) return validation;

    const doc = SupplementaryDocument.create(SupplementaryDocumentId.generate(), file, kind, scanResult, new Date());
    this._documents.push(doc);
    this._updatedOnUtc = new Date();
    this.raise(new SupplementaryDocumentAddedDomainEvent(this._updatedOnUtc));
    return Result.success();
  }

  public suspend(reason: string): Result {
    const transitionResult = VerificationStateMachine.ensureTransitionAllowed(this._status, EmployerProfileStatus.Suspended);
    if (transitionResult.isFailure) return transitionResult;

    this._statusBeforeSuspend = this._status;
    this._status = EmployerProfileStatus.Suspended;
    this._updatedOnUtc = new Date();
    this.raise(new EmployerProfileSuspendedDomainEvent(this._updatedOnUtc));
    return Result.success();
  }

  public reinstate(): Result {
    if (this._status !== EmployerProfileStatus.Suspended) return Result.success();

    const targetStatus = this._statusBeforeSuspend || EmployerProfileStatus.PendingVerification;
    const transitionResult = VerificationStateMachine.ensureTransitionAllowed(this._status, targetStatus);
    if (transitionResult.isFailure) return transitionResult;

    this._status = targetStatus;
    this._statusBeforeSuspend = null;
    this._updatedOnUtc = new Date();
    this.raise(new EmployerProfileReinstatedDomainEvent(this._updatedOnUtc));
    return Result.success();
  }

  public deactivate(): Result {
    this._status = EmployerProfileStatus.Deactivated;
    this._updatedOnUtc = new Date();
    this.raise(new EmployerProfileDeactivatedDomainEvent(this._updatedOnUtc));
    return Result.success();
  }

  private updateCompleteness(): void {
    this._completeness = EmployerProfileCompletenessService.evaluate({
      companyName: this._companyName,
      email: this._email,
      mobile: this._mobile,
      companyIdentifier: this._companyIdentifier,
      website: this._website,
      industry: this._industry,
      companySize: this._companySize,
      address: this._address,
      description: this._description
    });
  }

  public static reconstitute(data: any): EmployerProfile {
    const profile = new EmployerProfile(
      data.id,
      data.userId,
      data.companyName,
      data.email,
      data.mobile,
      data.companyIdentifier,
      data.createdOnUtc
    );
    profile._status = data.status;
    profile._website = data.website;
    profile._industry = data.industry;
    profile._companySize = data.companySize;
    profile._address = data.address;
    profile._description = data.description;
    profile._logo = data.logo;
    profile._verification = data.verification;
    profile._completeness = data.completeness;
    profile._statusBeforeSuspend = data.statusBeforeSuspend;
    profile._updatedOnUtc = data.updatedOnUtc;
    profile._images = data.images;
    profile._documents = data.documents;
    return profile;
  }
}
