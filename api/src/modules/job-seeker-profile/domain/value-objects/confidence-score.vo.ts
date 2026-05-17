import { ValueObject, Result, Error } from '@building-blocks/domain';

export class ConfidenceScore extends ValueObject {
  public readonly needsVerification: boolean;

  private constructor(public readonly value: number) {
    super();
    this.needsVerification = value < 70;
  }

  public static create(value: number): Result<ConfidenceScore> {
    if (value < 0 || value > 100) {
      return Result.failure(new Error('E-INVALID-CONFIDENCE', 'Confidence score must be between 0 and 100.'));
    }
    return Result.success(new ConfidenceScore(value));
  }
}
