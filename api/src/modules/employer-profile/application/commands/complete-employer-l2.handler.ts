import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { Result, Error } from '@building-blocks/domain';
import { 
  WebsiteUrl, CompanySize, Address, CompanyDescription 
} from '../../domain/value-objects';
import { EmployerProfileRepository, UnitOfWork } from '../repositories';

export class CompleteEmployerLevel2Command {
  constructor(
    public readonly userId: string,
    public readonly website: string,
    public readonly industry: string,
    public readonly companySize: string,
    public readonly address: {
      line1: string;
      line2: string | null;
      city: string;
      district: string;
      postcode: string | null;
      country: string;
    },
    public readonly description: string
  ) {}
}

@CommandHandler(CompleteEmployerLevel2Command)
export class CompleteEmployerLevel2Handler implements ICommandHandler<CompleteEmployerLevel2Command, Result> {
  constructor(
    @Inject('EmployerProfileRepository') private readonly repository: EmployerProfileRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async execute(command: CompleteEmployerLevel2Command): Promise<Result> {
    const profile = await this.repository.getByUserId(command.userId);
    if (!profile) return Result.failure(Error.create('NOT_FOUND', 'Employer profile not found'));

    // VO Validation
    const websiteResult = WebsiteUrl.create(command.website);
    const sizeResult = CompanySize.create(command.companySize);
    const addressResult = Address.create(
      command.address.line1,
      command.address.line2,
      command.address.city,
      command.address.district,
      command.address.postcode,
      command.address.country
    );
    const descResult = CompanyDescription.create(command.description);

    const combined = Result.combine([websiteResult, sizeResult, addressResult, descResult]);
    if (combined.isFailure) return combined;

    // Apply Domain Logic
    const result = profile.completeLevel2(
      websiteResult.value,
      command.industry,
      sizeResult.value,
      addressResult.value,
      descResult.value
    );

    if (result.isFailure) return result;

    // Persist
    await this.repository.update(profile);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
