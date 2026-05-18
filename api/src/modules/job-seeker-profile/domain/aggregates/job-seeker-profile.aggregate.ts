import { AggregateRoot, Result, Error } from '@building-blocks/domain';
import { PersonName } from '../value-objects/person-name.vo';
import { EmailAddress } from '../value-objects/email-address.vo';
import { MobileNumber } from '../value-objects/mobile-number.vo';
import { Gender } from '../value-objects/gender.vo';
import { Address } from '../value-objects/address.vo';
import { Money } from '../value-objects/money.vo';
import { JobPreferences } from '../value-objects/job-preferences.vo';
import { ProfileVisibility, ProfileVisibilityLevel } from '../value-objects/profile-visibility.vo';
import { PublicSharingSettings } from '../value-objects/public-sharing-settings.vo';
import { VerificationFlags } from '../value-objects/verification-flags.vo';
import { CompletenessScore } from '../value-objects/completeness-score.vo';
import { EducationEntry } from '../entities/education-entry.entity';
import { ExperienceEntry } from '../entities/experience-entry.entity';
import { ProfileSkill, SkillCategory, SkillTier } from '../entities/profile-skill.entity';
import { SupplementaryDocument, DocumentKind } from '../entities/supplementary-document.entity';
import { DateRange } from '../value-objects/date-range.vo';
import { FileReference } from '../value-objects/file-reference.vo';
import { VirusScanResult } from '../value-objects/virus-scan-result.vo';
import { CanonicalSkillRef } from '../value-objects/canonical-skill-ref.vo';
import { ProfileCompletenessCalculator } from '../services/profile-completeness-calculator.service';
import {
  JobSeekerRegisteredIntegrationEvent,
  ProfileLevel2CompletedIntegrationEvent,
  ProfileSkillsUpdatedIntegrationEvent,
  ProfileVisibilityChangedIntegrationEvent,
  SupplementaryDocumentUploadedIntegrationEvent,
  ProfileCompletenessChangedIntegrationEvent,
} from '../events/integration-events';
import {
  ProfileActivated,
  ProfileDeactivated,
  ProfileReactivated,
  ProfileVerificationChanged,
  PublicSharingEnabled,
  PublicSharingDisabled,
  PublicSharingSlugRegenerated,
} from '../events/domain-events';
import { v4 as uuidv4 } from 'uuid';

export enum ProfileStatus {
  PendingActivation = 'PendingActivation',
  Active = 'Active',
  Deactivated = 'Deactivated',
}

export class JobSeekerProfile extends AggregateRoot<string> {
  private readonly calculator = new ProfileCompletenessCalculator();

  private constructor(
    id: string,
    public readonly userId: string,
    public status: ProfileStatus,
    public name: PersonName,
    public email: EmailAddress,
    public mobile: MobileNumber,
    public gender: Gender,
    public education: EducationEntry[],
    public experience: ExperienceEntry[],
    public skills: ProfileSkill[],
    public preferences: JobPreferences | null,
    public currentAddress: Address | null,
    public permanentAddress: Address | null,
    public recentSalary: Money | null,
    public documents: SupplementaryDocument[],
    public visibility: ProfileVisibility,
    public publicSharing: PublicSharingSettings,
    public verification: VerificationFlags,
    public hasActiveResume: boolean,
    public completeness: CompletenessScore,
    public createdOnUtc: Date,
    public updatedOnUtc: Date
  ) {
    super(id);
  }

  public get isLevel2Complete(): boolean {
    return this.education.length > 0 || this.experience.length > 0;
  }

  public static register(
    id: string,
    userId: string,
    name: PersonName,
    email: EmailAddress,
    mobile: MobileNumber,
    gender: Gender
  ): Result<JobSeekerProfile> {
    const profile = new JobSeekerProfile(
      id,
      userId,
      ProfileStatus.PendingActivation,
      name,
      email,
      mobile,
      gender,
      [],
      [],
      [],
      null,
      null,
      null,
      null,
      [],
      ProfileVisibility.create(ProfileVisibilityLevel.Private).value!,
      PublicSharingSettings.create(false).value!,
      new VerificationFlags(false, false, false),
      false,
      CompletenessScore.create(30, []).value!,
      new Date(),
      new Date()
    );
    profile.raise(new JobSeekerRegisteredIntegrationEvent(id, userId, new Date()));
    return Result.success(profile);
  }

  public activate(): Result<void> {
    if (this.status === ProfileStatus.Deactivated) {
      return Result.failure(new Error('E-INVALID-STATE', 'Cannot activate deactivated profile.'));
    }
    if (this.status === ProfileStatus.Active) return Result.success();
    this.status = ProfileStatus.Active;
    this.updatedOnUtc = new Date();
    this.raise(new ProfileActivated(this.id));
    return Result.success();
  }

  public deactivate(): Result<void> {
    if (this.status !== ProfileStatus.Active) {
      return Result.failure(new Error('E-INVALID-STATE', 'Only active profile can be deactivated.'));
    }
    this.status = ProfileStatus.Deactivated;
    this.publicSharing = PublicSharingSettings.create(false).value!;
    this.updatedOnUtc = new Date();
    this.raise(new ProfileDeactivated(this.id));
    return Result.success();
  }

  public reactivate(): Result<void> {
    if (this.status !== ProfileStatus.Deactivated) {
      return Result.failure(new Error('E-INVALID-STATE', 'Only deactivated profile can be reactivated.'));
    }
    this.status = ProfileStatus.Active;
    this.updatedOnUtc = new Date();
    this.raise(new ProfileReactivated(this.id));
    return Result.success();
  }

  public addEducation(
    degree: string,
    institution: string,
    period: DateRange,
    gpa?: number
  ): Result<void> {
    const entry = EducationEntry.create(uuidv4(), degree, institution, period, gpa);
    if (entry.isFailure) return Result.failure(entry.error!);
    const wasL2 = this.isLevel2Complete;
    this.education.push(entry.value!);
    this.recomputeCompleteness(wasL2);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public addExperience(
    company: string,
    role: string,
    period: DateRange,
    isCurrent: boolean,
    responsibilities: string
  ): Result<void> {
    const entry = ExperienceEntry.create(uuidv4(), company, role, period, isCurrent, responsibilities);
    if (entry.isFailure) return Result.failure(entry.error!);
    const wasL2 = this.isLevel2Complete;
    this.experience.push(entry.value!);
    this.recomputeCompleteness(wasL2);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public addSkill(
    canonicalRef: CanonicalSkillRef,
    rawLabel: string,
    category: SkillCategory,
    tier: SkillTier,
    proficiency: number
  ): Result<void> {
    if (this.skills.some((s) => s.canonicalSkillRef.taxonomyCode === canonicalRef.taxonomyCode)) {
      return Result.failure(new Error('E-DUPLICATE-SKILL', 'Skill already exists on profile.'));
    }
    const skill = ProfileSkill.create(uuidv4(), canonicalRef, rawLabel, category, tier, proficiency);
    if (skill.isFailure) return Result.failure(skill.error!);
    this.skills.push(skill.value!);
    this.raise(
      new ProfileSkillsUpdatedIntegrationEvent(this.id, [canonicalRef.taxonomyCode], [], new Date())
    );
    this.recomputeCompleteness(this.isLevel2Complete);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public removeSkill(profileSkillId: string): Result<void> {
    const idx = this.skills.findIndex((s) => s.id === profileSkillId);
    if (idx < 0) return Result.failure(new Error('E-NOT-FOUND', 'Skill not found.'));
    const removed = this.skills[idx].canonicalSkillRef.taxonomyCode;
    this.skills.splice(idx, 1);
    this.raise(new ProfileSkillsUpdatedIntegrationEvent(this.id, [], [removed], new Date()));
    this.recomputeCompleteness(this.isLevel2Complete);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public setPreferences(jobPreferences: JobPreferences): Result<void> {
    this.preferences = jobPreferences;
    this.recomputeCompleteness(this.isLevel2Complete);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public setAddresses(current: Address, permanent?: Address): Result<void> {
    this.currentAddress = current;
    this.permanentAddress = permanent ?? null;
    this.recomputeCompleteness(this.isLevel2Complete);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public setRecentSalary(money: Money | null): Result<void> {
    this.recentSalary = money;
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public addSupplementaryDocument(
    file: FileReference,
    kind: DocumentKind,
    scanResult: VirusScanResult
  ): Result<void> {
    if (this.documents.length >= 10) {
      return Result.failure(new Error('E-UPLOAD-LIMIT-EXCEEDED', 'Maximum 10 supplementary documents.'));
    }
    const doc = SupplementaryDocument.create(uuidv4(), file, kind, scanResult);
    if (doc.isFailure) return Result.failure(doc.error!);
    this.documents.push(doc.value!);
    this.raise(
      new SupplementaryDocumentUploadedIntegrationEvent(this.id, doc.value!.id, kind, new Date())
    );
    this.recomputeCompleteness(this.isLevel2Complete);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public removeSupplementaryDocument(documentId: string): Result<void> {
    const before = this.documents.length;
    this.documents = this.documents.filter((d) => d.id !== documentId);
    if (this.documents.length === before) {
      return Result.failure(new Error('E-NOT-FOUND', 'Document not found.'));
    }
    this.recomputeCompleteness(this.isLevel2Complete);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public setVisibility(level: ProfileVisibilityLevel): Result<void> {
    const vis = ProfileVisibility.create(level);
    if (vis.isFailure) return Result.failure(vis.error!);
    this.visibility = vis.value!;
    this.raise(new ProfileVisibilityChangedIntegrationEvent(this.id, level, new Date()));
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public enablePublicSharing(slug: string, qrCodeRef: FileReference): Result<void> {
    if (this.status !== ProfileStatus.Active) {
      return Result.failure(new Error('E-INVALID-STATE', 'Profile must be active.'));
    }
    if (this.completeness.percentage !== 100) {
      return Result.failure(new Error('E-SHARE-PROFILE-INCOMPLETE', 'Profile must be 100% complete.'));
    }
    const settings = PublicSharingSettings.create(true, slug, qrCodeRef);
    if (settings.isFailure) return Result.failure(settings.error!);
    this.publicSharing = settings.value!;
    this.raise(new PublicSharingEnabled(this.id));
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public disablePublicSharing(): Result<void> {
    this.publicSharing = PublicSharingSettings.create(false).value!;
    this.raise(new PublicSharingDisabled(this.id));
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public regeneratePublicSlug(newSlug: string, newQrCodeRef: FileReference): Result<void> {
    if (!this.publicSharing.enabled) {
      return Result.failure(new Error('E-SHARE-DISABLED', 'Public sharing is not enabled.'));
    }
    const settings = PublicSharingSettings.create(true, newSlug, newQrCodeRef);
    if (settings.isFailure) return Result.failure(settings.error!);
    this.publicSharing = settings.value!;
    this.raise(new PublicSharingSlugRegenerated(this.id, newSlug));
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public markResumeAttached(): Result<void> {
    this.hasActiveResume = true;
    this.recomputeCompleteness(this.isLevel2Complete);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public markResumeDetached(): Result<void> {
    this.hasActiveResume = false;
    this.recomputeCompleteness(this.isLevel2Complete);
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public applyIdentityVerified(): Result<void> {
    this.verification = new VerificationFlags(true, this.verification.educationVerified, this.verification.selfAttested);
    this.raise(new ProfileVerificationChanged(this.id));
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public applyEducationVerified(): Result<void> {
    this.verification = new VerificationFlags(this.verification.identityVerified, true, this.verification.selfAttested);
    this.raise(new ProfileVerificationChanged(this.id));
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  public markSelfAttested(): Result<void> {
    this.verification = new VerificationFlags(
      this.verification.identityVerified,
      this.verification.educationVerified,
      true
    );
    this.raise(new ProfileVerificationChanged(this.id));
    this.updatedOnUtc = new Date();
    return Result.success();
  }

  private recomputeCompleteness(wasL2Complete: boolean): void {
    const oldPct = this.completeness.percentage;
    const scoreResult = this.calculator.calculate(this);
    if (scoreResult.isFailure) return;
    this.completeness = scoreResult.value!;
    const isL2Now = this.isLevel2Complete;
    if (!wasL2Complete && isL2Now) {
      this.raise(
        new ProfileLevel2CompletedIntegrationEvent(this.id, this.completeness.percentage, new Date())
      );
    }
    if (oldPct !== this.completeness.percentage) {
      this.raise(new ProfileCompletenessChangedIntegrationEvent(this.id, this.completeness.percentage, new Date()));
    }
  }
}
