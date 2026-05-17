import { ValueObject, Result, Error } from '@building-blocks/domain';

export class EmailAddress extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string): Result<EmailAddress> {
    const formatted = value?.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formatted || !emailRegex.test(formatted)) {
      return Result.failure(new Error('E-REG-INVALID-EMAIL', 'Invalid email address format.'));
    }

    return Result.success(new EmailAddress(formatted));
  }
}
