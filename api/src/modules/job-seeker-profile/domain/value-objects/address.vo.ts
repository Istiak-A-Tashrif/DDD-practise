import { ValueObject, Result, Error } from '@building-blocks/domain';

export class Address extends ValueObject {
  private constructor(
    public readonly line1: string,
    public readonly line2: string | undefined,
    public readonly city: string,
    public readonly district: string,
    public readonly postcode: string | undefined,
    public readonly country: string
  ) {
    super();
  }

  public static create(line1: string, line2: string | undefined, city: string, district: string, postcode: string | undefined, country: string): Result<Address> {
    if (!line1 || !city || !district || !country) {
      return Result.failure(new Error('E-INVALID-ADDRESS', 'Line1, City, District, and Country are required.'));
    }
    return Result.success(new Address(line1, line2, city, district, postcode, country));
  }
}
