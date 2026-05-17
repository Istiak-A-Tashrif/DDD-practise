import { Result } from '@building-blocks/domain';
import { CanonicalSkillRef } from '../../domain/value-objects/canonical-skill-ref.vo';

export interface ITaxonomyApi {
  mapSkill(rawSkillLabel: string): Promise<Result<CanonicalSkillRef>>;
  isValidSkillCode(taxonomyCode: string): Promise<boolean>;
}
