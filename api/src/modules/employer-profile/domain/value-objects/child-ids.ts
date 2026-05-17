import { Id, Result, Error } from '@building-blocks/domain';
import { v4 as uuidv4, validate as uuidValidate } from 'uuid';

export class CompanyImageId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<CompanyImageId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid CompanyImageId format'));
    }
    return Result.success(new CompanyImageId(value));
  }

  public static generate(): CompanyImageId {
    return new CompanyImageId(uuidv4());
  }
}

export class SupplementaryDocumentId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<SupplementaryDocumentId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid SupplementaryDocumentId format'));
    }
    return Result.success(new SupplementaryDocumentId(value));
  }

  public static generate(): SupplementaryDocumentId {
    return new SupplementaryDocumentId(uuidv4());
  }
}

export class ShortlistId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<ShortlistId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid ShortlistId format'));
    }
    return Result.success(new ShortlistId(value));
  }

  public static generate(): ShortlistId {
    return new ShortlistId(uuidv4());
  }
}

export class ShortlistMemberId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<ShortlistMemberId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid ShortlistMemberId format'));
    }
    return Result.success(new ShortlistMemberId(value));
  }

  public static generate(): ShortlistMemberId {
    return new ShortlistMemberId(uuidv4());
  }
}
