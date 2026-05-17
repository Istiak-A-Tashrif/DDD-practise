import { ValueObject, Result, Error } from '@building-blocks/domain';

export class PasswordHash extends ValueObject {
  private constructor(
    public readonly algorithm: string,
    public readonly value: string
  ) {
    super();
  }

  public static create(algorithm: string, value: string): Result<PasswordHash> {
    if (!algorithm || algorithm !== 'argon2id') {
      return Result.failure(Error.create('INVALID_HASH_ALGORITHM', 'Hash algorithm must be argon2id'));
    }
    if (!value || value.trim().length === 0) {
      return Result.failure(Error.create('INVALID_HASH_VALUE', 'Hash value cannot be empty'));
    }
    return Result.success(new PasswordHash(algorithm, value));
  }
}
