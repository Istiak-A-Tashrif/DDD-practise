import { ValueObject, Result, Error } from '@building-blocks/domain';

export enum CompanySizeValue {
  Micro = 'Micro',
  Small = 'Small',
  Medium = 'Medium',
  Large = 'Large'
}

export class CompanySize extends ValueObject {
  private constructor(public readonly value: CompanySizeValue) {
    super();
  }

  public static create(value: string): Result<CompanySize> {
    if (!Object.values(CompanySizeValue).includes(value as CompanySizeValue)) {
      return Result.failure(Error.create('INVALID_COMPANY_SIZE', `Invalid company size. Must be one of: ${Object.values(CompanySizeValue).join(', ')}`));
    }
    return Result.success(new CompanySize(value as CompanySizeValue));
  }
}
