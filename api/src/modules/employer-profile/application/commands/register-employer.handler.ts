import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { Result, Error } from '@building-blocks/domain';
import { EmployerProfile } from '../../domain/employer-profile';
import { 
  CompanyName, EmailAddress, MobileNumber, CompanyIdentifier 
} from '../../domain/value-objects';
import { EmployerProfileRepository, UnitOfWork } from '../repositories';
import { IdentityProvisioningApi } from '../ports';

export class RegisterEmployerCommand {
  constructor(
    public readonly companyName: string,
    public readonly email: string,
    public readonly mobile: string,
    public readonly companyIdentifier: string,
    public readonly password: string
  ) {}
}

@CommandHandler(RegisterEmployerCommand)
export class RegisterEmployerHandler implements ICommandHandler<RegisterEmployerCommand, Result<string>> {
  constructor(
    @Inject('EmployerProfileRepository') private readonly repository: EmployerProfileRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('IdentityProvisioningApi') private readonly identityApi: IdentityProvisioningApi
  ) {}

  async execute(command: RegisterEmployerCommand): Promise<Result<string>> {
    // 1. VO Validation (Domain rules)
    const nameResult = CompanyName.create(command.companyName);
    const emailResult = EmailAddress.create(command.email);
    const mobileResult = MobileNumber.create(command.mobile);
    const identifierResult = CompanyIdentifier.create(command.companyIdentifier);

    const combined = Result.combine([nameResult, emailResult, mobileResult, identifierResult]);
    if (combined.isFailure) return Result.failure(combined.error!);

    // 2. Pre-check uniqueness (local)
    const exists = await this.repository.companyIdentifierExists(command.companyIdentifier);
    if (exists) {
      return Result.failure(Error.create('E-REG-DUPLICATE', 'Company identifier already registered'));
    }

    // 3. Call Identity BC (Synchronous Port)
    const identityResult = await this.identityApi.provisionCredential(
      command.email,
      command.mobile,
      command.password,
      'Employer'
    );

    if (identityResult.isFailure) {
      // Surface BC-1 error codes verbatim
      return Result.failure(identityResult.error!);
    }

    // 4. Create Profile
    const profile = EmployerProfile.register(
      identityResult.value.userId,
      nameResult.value,
      emailResult.value,
      mobileResult.value,
      identifierResult.value
    );

    // 5. Persist
    await this.repository.add(profile);
    await this.unitOfWork.saveChanges();

    return Result.success(profile.id.value);
  }
}
