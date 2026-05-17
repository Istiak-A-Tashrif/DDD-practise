import { ValueObject, Result, Error } from '@building-blocks/domain';

export class RawPassword extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string, isResetPath: boolean = false): Result<RawPassword> {
    const errorCode = isResetPath ? 'E-RESET-INVALID-PASSWORD' : 'E-REG-INVALID-PASSWORD';

    if (!value || value.length < 10) {
      return Result.failure(
        Error.create(errorCode, 'Password must be at least 10 characters long')
      );
    }

    let classesCount = 0;
    if (/[a-z]/.test(value)) classesCount++;
    if (/[A-Z]/.test(value)) classesCount++;
    if (/\d/.test(value)) classesCount++;
    // Common symbol character class check
    if (/[!@#$%^&*(),.?":{}|<>_+\-[\]\\/`~]/.test(value)) classesCount++;

    if (classesCount < 3) {
      return Result.failure(
        Error.create(
          errorCode,
          'Password must contain at least 3 of the following: lowercase, uppercase, digits, symbols'
        )
      );
    }

    return Result.success(new RawPassword(value));
  }
}
