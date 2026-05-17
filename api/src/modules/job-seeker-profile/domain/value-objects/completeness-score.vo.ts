import { ValueObject, Result, Error } from '@building-blocks/domain';

export class CompletenessScore extends ValueObject {
  private constructor(
    public readonly percentage: number,
    public readonly missingSections: string[]
  ) {
    super();
  }

  public static create(percentage: number, missingSections: string[]): Result<CompletenessScore> {
    if (percentage < 0 || percentage > 100) {
      return Result.failure(new Error('E-INVALID-COMPLETENESS', 'Percentage must be between 0 and 100.'));
    }
    return Result.success(new CompletenessScore(percentage, missingSections));
  }
}
