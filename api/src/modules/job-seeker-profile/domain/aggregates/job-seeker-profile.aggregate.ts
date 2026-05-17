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
import { ProfileSkill } from '../entities/profile-skill.entity';
import { SupplementaryDocument } from '../entities/supplementary-document.entity';
import { JobSeekerRegisteredIntegrationEvent, ProfileLevel2CompletedIntegrationEvent, ProfileSkillsUpdatedIntegrationEvent, ProfileVisibilityChangedIntegrationEvent, SupplementaryDocumentUploadedIntegrationEvent, ProfileCompletenessChangedIntegrationEvent } from '../events/integration-events';
import { ProfileActivated, ProfileDeactivated, ProfileReactivated, ProfileVerificationChanged, PublicSharingEnabled, PublicSharingDisabled, PublicSharingSlugRegenerated } from '../events/domain-events';

export enum ProfileStatus { PendingActivation = 'PendingActivation', Active = 'Active', Deactivated = 'Deactivated' }

export class JobSeekerProfile extends AggregateRoot<string> {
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

  public static register(id: string, userId: string, name: PersonName, email: EmailAddress, mobile: MobileNumber, gender: Gender): Result<JobSeekerProfile> {
    const profile = new JobSeekerProfile(
      id, userId, ProfileStatus.PendingActivation, name, email, mobile, gender,
      [], [], [], null, null, null, null, [],
      ProfileVisibility.create(ProfileVisibilityLevel.Private).value,
      PublicSharingSettings.create(false).value,
      new VerificationFlags(false, false, false),
      false,
      CompletenessScore.create(30, []).value,
      new Date(), new Date()
    );
    profile.raise(new JobSeekerRegisteredIntegrationEvent(id, userId, new Date()));
    return Result.success(profile);
  }

  public activate(): Result<void> {
    if (this.status === ProfileStatus.Deactivated) return Result.failure(new Error('E-INVALID-STATE', 'Cannot activate deactivated profile.'));
    if (this.status === ProfileStatus.Active) return Result.success();
    this.status = ProfileStatus.Active;
    this.raise(new ProfileActivated(this.id));
    return Result.success();
  }

  public deactivate(): Result<void> {
    if (this.status !== ProfileStatus.Active) return Result.failure(new Error('E-INVALID-STATE', 'Only active profile can be deactivated.'));
    this.status = ProfileStatus.Deactivated;
    this.publicSharing = PublicSharingSettings.create(false).value;
    this.raise(new ProfileDeactivated(this.id));
    return Result.success();
  }

  // To be expanded with other behaviors...
}
