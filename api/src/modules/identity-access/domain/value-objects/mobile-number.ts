import { ValueObject, Result, Error } from '@building-blocks/domain';

export class MobileNumber extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string): Result<MobileNumber> {
    if (!value || value.trim().length === 0) {
      return Result.failure(Error.create('INVALID_MOBILE', 'Mobile number cannot be empty'));
    }

    const mobileRegex = /^\+[1-9]\d{1,14}$/;
    let processedValue = value.trim();

    if (!processedValue.startsWith('+')) {
      if (processedValue.startsWith('0')) {
        processedValue = '+880' + processedValue.substring(1);
      } else if (processedValue.startsWith('1')) {
        processedValue = '+880' + processedValue;
      } else {
        processedValue = '+880' + processedValue;
      }
    }

    if (!mobileRegex.test(processedValue)) {
      return Result.failure(Error.create('INVALID_MOBILE', 'Invalid mobile number format (E.164 required)'));
    }

    return Result.success(new MobileNumber(processedValue));
  }
}
