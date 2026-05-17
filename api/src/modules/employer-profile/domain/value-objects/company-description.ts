import { ValueObject, Result, Error } from '@building-blocks/domain';

export class CompanyDescription extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string): Result<CompanyDescription> {
    if (value === null || value === undefined) {
      return Result.failure(Error.create('INVALID_DESCRIPTION', 'Description cannot be null or undefined'));
    }

    if (value.length > 5000) {
      return Result.failure(Error.create('INVALID_DESCRIPTION', 'Description cannot exceed 5000 characters'));
    }

    return Result.success(new CompanyDescription(value));
  }
}
