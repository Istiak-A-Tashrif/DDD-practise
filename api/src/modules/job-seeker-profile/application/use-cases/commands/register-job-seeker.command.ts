import { Result } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { ICommandHandler, CommandHandler } from '@nestjs/cqrs';
import { IIdentityProvisioningApi } from '../../ports/identity-provisioning.port';
import { IJobSeekerProfileRepository, IProfileHistoryRepository, IUnitOfWork } from '../../ports/repositories.port';
import { JobSeekerProfile } from '../../../domain/aggregates/job-seeker-profile.aggregate';
import { ProfileHistory } from '../../../domain/aggregates/profile-history.aggregate';
import { PersonName } from '../../../domain/value-objects/person-name.vo';
import { EmailAddress } from '../../../domain/value-objects/email-address.vo';
import { MobileNumber } from '../../../domain/value-objects/mobile-number.vo';
import { Gender } from '../../../domain/value-objects/gender.vo';
import { v4 as uuidv4 } from 'uuid';

export class RegisterJobSeekerCommand {
  constructor(
    public readonly firstName: string,
    public readonly lastName: string,
    public readonly email: string,
    public readonly mobile: string,
    public readonly gender: string,
    public readonly password: string // Passed to BC-1, never stored here
  ) {}
}

@CommandHandler(RegisterJobSeekerCommand)
export class RegisterJobSeekerCommandHandler implements ICommandHandler<RegisterJobSeekerCommand, Result<string>> {
  constructor(
    @Inject('IIdentityProvisioningApi') private readonly identityApi: IIdentityProvisioningApi,
    @Inject('IJobSeekerProfileRepository') private readonly profileRepo: IJobSeekerProfileRepository,
    @Inject('IProfileHistoryRepository') private readonly historyRepo: IProfileHistoryRepository,
    @Inject('IUnitOfWork') private readonly uow: IUnitOfWork
  ) {}

  async execute(command: RegisterJobSeekerCommand): Promise<Result<string>> {
    // 1. VO validation
    const nameResult = PersonName.create(command.firstName, command.lastName);
    const emailResult = EmailAddress.create(command.email);
    const mobileResult = MobileNumber.create(command.mobile);
    const genderResult = Gender.create(command.gender);

    if (nameResult.isFailure) return Result.failure(nameResult.error!);
    if (emailResult.isFailure) return Result.failure(emailResult.error!);
    if (mobileResult.isFailure) return Result.failure(mobileResult.error!);
    if (genderResult.isFailure) return Result.failure(genderResult.error!);

    // 2. Call BC-1 Identity API
    const provisionResult = await this.identityApi.provisionCredential(command.email, command.mobile, command.password, 'JobSeeker');
    if (provisionResult.isFailure) {
      return Result.failure(provisionResult.error!); // Propagate E-REG-DUPLICATE etc.
    }
    
    const userId = (provisionResult.value as { userId: string }).userId;
    const profileId = uuidv4();

    // 3. Register Aggregate
    const profileResult = JobSeekerProfile.register(
      profileId,
      userId,
      nameResult.value!,
      emailResult.value!,
      mobileResult.value!,
      genderResult.value!
    );
    if (profileResult.isFailure) return Result.failure(profileResult.error!);

    // 4. Start History
    const historyResult = ProfileHistory.start(uuidv4(), profileId);

    // 5. Persist
    await this.profileRepo.add(profileResult.value!);
    await this.historyRepo.add(historyResult.value!);
    await this.uow.saveChanges();

    return Result.success(profileId);
  }
}
