import { ValueObject, Result, Error } from '@building-blocks/domain';
import { Money } from './money.vo';

export class SalaryExpectation extends ValueObject {
  private constructor(public readonly min: Money, public readonly max: Money) {
    super();
  }

  public static create(min: Money, max: Money): Result<SalaryExpectation> {
    if (min.currency !== max.currency) {
      return Result.failure(new Error('E-INVALID-SALARY-EXPECTATION', 'Currencies must match.'));
    }
    if (min.amount > max.amount) {
      return Result.failure(new Error('E-INVALID-SALARY-EXPECTATION', 'Min salary must be less than or equal to max salary.'));
    }
    return Result.success(new SalaryExpectation(min, max));
  }
}
