import { Id, Result, Error } from '@building-blocks/domain';
import { v4 as uuidv4, validate as uuidValidate } from 'uuid';

export class EmployerProfileId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<EmployerProfileId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid EmployerProfileId format'));
    }
    return Result.success(new EmployerProfileId(value));
  }

  public static generate(): EmployerProfileId {
    return new EmployerProfileId(uuidv4());
  }
}
