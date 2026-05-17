import { ValueObject, Result, Error } from '@building-blocks/domain';

export class PersonName extends ValueObject {
  private constructor(public readonly first: string, public readonly last: string) {
    super();
  }

  public static create(first: string, last: string): Result<PersonName> {
    const trimmedFirst = first?.trim() || '';
    const trimmedLast = last?.trim() || '';

    if (!trimmedFirst || trimmedFirst.length > 100) {
      return Result.failure(new Error('E-INVALID-NAME', 'First name must be between 1 and 100 characters.'));
    }
    if (!trimmedLast || trimmedLast.length > 100) {
      return Result.failure(new Error('E-INVALID-NAME', 'Last name must be between 1 and 100 characters.'));
    }

    return Result.success(new PersonName(trimmedFirst, trimmedLast));
  }
}
