import { ValueObject, Result } from '@building-blocks/domain';

export class ProfileCompleteness extends ValueObject {
  private constructor(
    public readonly level1Complete: boolean,
    public readonly level2Complete: boolean
  ) {
    super();
  }

  public static create(level1Complete: boolean, level2Complete: boolean): Result<ProfileCompleteness> {
    return Result.success(new ProfileCompleteness(level1Complete, level2Complete));
  }

  public static initial(): ProfileCompleteness {
    return new ProfileCompleteness(false, false);
  }
}
