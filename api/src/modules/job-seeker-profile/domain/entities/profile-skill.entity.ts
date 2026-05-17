import { Entity, Result, Error } from '@building-blocks/domain';
import { CanonicalSkillRef } from '../value-objects/canonical-skill-ref.vo';

export enum SkillCategory { Hard = 'Hard', Soft = 'Soft' }
export enum SkillTier { Primary = 'Primary', Secondary = 'Secondary' }

export class ProfileSkill extends Entity<string> {
  private constructor(
    id: string,
    public canonicalSkillRef: CanonicalSkillRef,
    public rawLabel: string,
    public category: SkillCategory,
    public tier: SkillTier,
    public proficiency: number
  ) {
    super(id);
  }

  public static create(id: string, canonicalSkillRef: CanonicalSkillRef, rawLabel: string, category: SkillCategory, tier: SkillTier, proficiency: number): Result<ProfileSkill> {
    if (proficiency < 1 || proficiency > 5) {
      return Result.failure(new Error('E-INVALID-SKILL', 'Proficiency must be between 1 and 5.'));
    }
    return Result.success(new ProfileSkill(id, canonicalSkillRef, rawLabel, category, tier, proficiency));
  }
}
