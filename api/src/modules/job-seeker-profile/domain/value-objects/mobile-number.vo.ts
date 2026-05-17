import { ValueObject, Result, Error } from '@building-blocks/domain';

export class MobileNumber extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string): Result<MobileNumber> {
    const phoneRegex = /^\+[1-9]\d{1,14}$/; // E.164
    let formatted = value?.trim();
    if (formatted && !formatted.startsWith('+')) {
      formatted = `+880${formatted.replace(/^0+/, '')}`; // Default to +880
    }
    if (!formatted || !phoneRegex.test(formatted)) {
      return Result.failure(new Error('E-REG-INVALID-MOBILE', 'Invalid mobile number format.'));
    }
    return Result.success(new MobileNumber(formatted));
  }
}
