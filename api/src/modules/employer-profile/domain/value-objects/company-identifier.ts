import { ValueObject, Result, Error } from '@building-blocks/domain';

export class CompanyIdentifier extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string): Result<CompanyIdentifier> {
    if (!value || value.trim().length === 0) {
      return Result.failure(Error.create('INVALID_COMPANY_IDENTIFIER', 'Company identifier cannot be empty'));
    }

    const trimmedValue = value.trim();
    const alphanumericRegex = /^[a-zA-Z0-9]+$/;
    if (!alphanumericRegex.test(trimmedValue)) {
      return Result.failure(Error.create('INVALID_COMPANY_IDENTIFIER', 'Company identifier must be alphanumeric'));
    }

    return Result.success(new CompanyIdentifier(trimmedValue));
  }
}
