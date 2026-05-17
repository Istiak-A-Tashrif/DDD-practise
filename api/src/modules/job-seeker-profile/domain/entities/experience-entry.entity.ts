import { Entity, Result, Error } from '@building-blocks/domain';
import { DateRange } from '../value-objects/date-range.vo';

export class ExperienceEntry extends Entity<string> {
  private constructor(
    id: string,
    public company: string,
    public role: string,
    public period: DateRange,
    public isCurrent: boolean,
    public responsibilities: string
  ) {
    super(id);
  }

  public static create(id: string, company: string, role: string, period: DateRange, isCurrent: boolean, responsibilities: string): Result<ExperienceEntry> {
    if (isCurrent && period.end) {
      return Result.failure(new Error('E-INVALID-EXPERIENCE', 'Current experience cannot have an end date.'));
    }
    return Result.success(new ExperienceEntry(id, company, role, period, isCurrent, responsibilities));
  }
}
