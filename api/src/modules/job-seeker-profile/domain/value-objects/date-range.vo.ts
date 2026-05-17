import { ValueObject, Result, Error } from '@building-blocks/domain';

export class DateRange extends ValueObject {
  private constructor(public readonly start: Date, public readonly end?: Date) {
    super();
  }

  public static create(start: Date, end?: Date): Result<DateRange> {
    if (end && start > end) {
      return Result.failure(new Error('E-INVALID-DATE-RANGE', 'Start date must be before or equal to end date.'));
    }
    return Result.success(new DateRange(start, end));
  }
}
