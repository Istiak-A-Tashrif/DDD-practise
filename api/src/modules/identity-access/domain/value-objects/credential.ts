import { ValueObject, Result, Error } from '@building-blocks/domain';
import { EmailAddress } from './email-address';
import { MobileNumber } from './mobile-number';
import { PasswordHash } from './password-hash';

export class Credential extends ValueObject {
  private constructor(
    public readonly email: EmailAddress,
    public readonly mobile: MobileNumber,
    public readonly passwordHash: PasswordHash
  ) {
    super();
  }

  public static create(
    email: EmailAddress,
    mobile: MobileNumber,
    passwordHash: PasswordHash
  ): Result<Credential> {
    if (!email) {
      return Result.failure(Error.create('INVALID_CREDENTIAL', 'Email address is required'));
    }
    if (!mobile) {
      return Result.failure(Error.create('INVALID_CREDENTIAL', 'Mobile number is required'));
    }
    if (!passwordHash) {
      return Result.failure(Error.create('INVALID_CREDENTIAL', 'Password hash is required'));
    }
    return Result.success(new Credential(email, mobile, passwordHash));
  }
}
