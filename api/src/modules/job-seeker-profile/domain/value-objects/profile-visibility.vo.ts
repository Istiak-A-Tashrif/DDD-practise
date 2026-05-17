import { ValueObject, Result, Error } from '@building-blocks/domain';

export enum ProfileVisibilityLevel {
  Private = 'Private',
  RecruitersOnly = 'RecruitersOnly',
  Public = 'Public'
}

export class ProfileVisibility extends ValueObject {
  private constructor(public readonly level: ProfileVisibilityLevel) {
    super();
  }

  public static create(level: string): Result<ProfileVisibility> {
    if (!Object.values(ProfileVisibilityLevel).includes(level as ProfileVisibilityLevel)) {
      return Result.failure(new Error('E-INVALID-VISIBILITY', 'Invalid visibility level.'));
    }
    return Result.success(new ProfileVisibility(level as ProfileVisibilityLevel));
  }
}
