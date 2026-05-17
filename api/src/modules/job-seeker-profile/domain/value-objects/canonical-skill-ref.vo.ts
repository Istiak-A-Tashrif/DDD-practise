import { ValueObject, Result, Error } from '@building-blocks/domain';

export class CanonicalSkillRef extends ValueObject {
  private constructor(public readonly taxonomyCode: string, public readonly displayLabel: string) {
    super();
  }

  public static create(taxonomyCode: string, displayLabel: string): Result<CanonicalSkillRef> {
    if (!taxonomyCode) {
      return Result.failure(new Error('E-INVALID-SKILL-REF', 'Taxonomy code is required.'));
    }
    return Result.success(new CanonicalSkillRef(taxonomyCode, displayLabel));
  }
}
