import { ValueObject, Result, Error } from '@building-blocks/domain';

export class Money extends ValueObject {
  private constructor(public readonly amount: number, public readonly currency: string) {
    super();
  }

  public static create(amount: number, currency: string = 'BDT'): Result<Money> {
    if (amount < 0) {
      return Result.failure(new Error('E-INVALID-MONEY', 'Amount cannot be negative.'));
    }
    return Result.success(new Money(amount, currency));
  }
}
