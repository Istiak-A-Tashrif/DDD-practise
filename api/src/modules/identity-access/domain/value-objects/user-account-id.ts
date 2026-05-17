import { Id, Result, Error } from '@building-blocks/domain';
import { v4 as uuidv4, validate as uuidValidate } from 'uuid';

export class UserAccountId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<UserAccountId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid UserAccountId format'));
    }
    return Result.success(new UserAccountId(value));
  }

  public static generate(): UserAccountId {
    return new UserAccountId(uuidv4());
  }
}
