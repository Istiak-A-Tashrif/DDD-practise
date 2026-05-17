import { Entity, Result } from '@building-blocks/domain';
import { DateRange } from '../value-objects/date-range.vo';

export class EducationEntry extends Entity<string> {
  private constructor(
    id: string,
    public degree: string,
    public institution: string,
    public period: DateRange,
    public gpa?: number
  ) {
    super(id);
  }

  public static create(id: string, degree: string, institution: string, period: DateRange, gpa?: number): Result<EducationEntry> {
    return Result.success(new EducationEntry(id, degree, institution, period, gpa));
  }
}
