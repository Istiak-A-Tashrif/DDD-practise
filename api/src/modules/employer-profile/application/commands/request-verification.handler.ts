import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { Result, Error } from '@building-blocks/domain';
import { EmployerProfileRepository, UnitOfWork } from '../repositories';

export class RequestEmployerVerificationCommand {
  constructor(public readonly userId: string) {}
}

@CommandHandler(RequestEmployerVerificationCommand)
export class RequestEmployerVerificationHandler implements ICommandHandler<RequestEmployerVerificationCommand, Result> {
  constructor(
    @Inject('EmployerProfileRepository') private readonly repository: EmployerProfileRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async execute(command: RequestEmployerVerificationCommand): Promise<Result> {
    const profile = await this.repository.getByUserId(command.userId);
    if (!profile) return Result.failure(Error.create('NOT_FOUND', 'Employer profile not found'));

    const result = profile.beginAutomaticVerification();
    if (result.isFailure) return result;

    await this.repository.update(profile);
    await this.unitOfWork.saveChanges();

    return Result.success();
  }
}
