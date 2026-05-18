import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { ICommandHandler, CommandHandler } from '@nestjs/cqrs';
import { IJobSeekerProfileRepository, IProfileHistoryRepository, IUnitOfWork } from '../../ports/repositories.port';
import { DateRange } from '../../../domain/value-objects/date-range.vo';

export class AddEducationEntryCommand {
  constructor(
    public readonly userId: string,
    public readonly degree: string,
    public readonly institution: string,
    public readonly start: Date,
    public readonly end?: Date,
    public readonly gpa?: number
  ) {}
}

@CommandHandler(AddEducationEntryCommand)
export class AddEducationEntryCommandHandler implements ICommandHandler<AddEducationEntryCommand, Result<void>> {
  constructor(
    @Inject('IJobSeekerProfileRepository') private readonly profileRepo: IJobSeekerProfileRepository,
    @Inject('IProfileHistoryRepository') private readonly historyRepo: IProfileHistoryRepository,
    @Inject('IUnitOfWork') private readonly uow: IUnitOfWork
  ) {}

  async execute(command: AddEducationEntryCommand): Promise<Result<void>> {
    const profile = await this.profileRepo.getByUserId(command.userId);
    if (!profile) return Result.failure(new Error('E-NOT-FOUND', 'Profile not found.'));

    const dateRangeResult = DateRange.create(command.start, command.end);
    if (dateRangeResult.isFailure) return Result.failure(dateRangeResult.error!);

    const addResult = profile.addEducation(
      command.degree,
      command.institution,
      dateRangeResult.value!,
      command.gpa
    );
    if (addResult.isFailure) return Result.failure(addResult.error!);

    const history = await this.historyRepo.getByProfileId(profile.id);
    if (history) {
      history.appendEdit(JSON.stringify(profile), ['education']);
      await this.historyRepo.update(history);
    }

    await this.profileRepo.update(profile);
    await this.uow.saveChanges();

    return Result.success();
  }
}
