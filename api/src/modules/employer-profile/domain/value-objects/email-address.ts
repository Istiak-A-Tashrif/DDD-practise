import { ValueObject, Result, Error } from '@building-blocks/domain';

export class EmailAddress extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string): Result<EmailAddress> {
    if (!value || value.trim().length === 0) {
      return Result.failure(Error.create('INVALID_EMAIL', 'Email address cannot be empty'));
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      return Result.failure(Error.create('INVALID_EMAIL', 'Invalid email address format'));
    }

    return Result.success(new EmailAddress(value.trim().toLowerCase()));
  }
}
