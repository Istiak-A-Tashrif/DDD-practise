import { ValueObject, Result, Error } from '@building-blocks/domain';

export class CompanyName extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string): Result<CompanyName> {
    if (!value || value.trim().length === 0) {
      return Result.failure(Error.create('INVALID_COMPANY_NAME', 'Company name cannot be empty'));
    }

    const trimmedValue = value.trim();
    if (trimmedValue.length > 200) {
      return Result.failure(Error.create('INVALID_COMPANY_NAME', 'Company name cannot exceed 200 characters'));
    }

    return Result.success(new CompanyName(trimmedValue));
  }
}
