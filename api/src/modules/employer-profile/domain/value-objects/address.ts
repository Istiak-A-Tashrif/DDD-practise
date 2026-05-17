import { ValueObject, Result, Error } from '@building-blocks/domain';

export class Address extends ValueObject {
  private constructor(
    public readonly line1: string,
    public readonly line2: string | null,
    public readonly city: string,
    public readonly district: string,
    public readonly postcode: string | null,
    public readonly country: string
  ) {
    super();
  }

  public static create(
    line1: string,
    line2: string | null,
    city: string,
    district: string,
    postcode: string | null,
    country: string
  ): Result<Address> {
    const errors: string[] = [];

    if (!line1 || line1.trim().length === 0) errors.push('Line 1 is required');
    if (!city || city.trim().length === 0) errors.push('City is required');
    if (!district || district.trim().length === 0) errors.push('District is required');
    if (!country || country.trim().length === 0) errors.push('Country is required');

    if (errors.length > 0) {
      return Result.failure(Error.create('INVALID_ADDRESS', errors.join(', ')));
    }

    return Result.success(new Address(
      line1.trim(),
      line2 ? line2.trim() : null,
      city.trim(),
      district.trim(),
      postcode ? postcode.trim() : null,
      country.trim()
    ));
  }
}
