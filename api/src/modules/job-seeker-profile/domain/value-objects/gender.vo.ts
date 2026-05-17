import { ValueObject, Result, Error } from '@building-blocks/domain';

export enum GenderType {
  Male = 'Male',
  Female = 'Female',
  Other = 'Other',
  PreferNotToSay = 'PreferNotToSay'
}

export class Gender extends ValueObject {
  private constructor(public readonly value: GenderType) {
    super();
  }

  public static create(value: string): Result<Gender> {
    if (!Object.values(GenderType).includes(value as GenderType)) {
      return Result.failure(new Error('E-INVALID-GENDER', 'Invalid gender.'));
    }
    return Result.success(new Gender(value as GenderType));
  }
}
