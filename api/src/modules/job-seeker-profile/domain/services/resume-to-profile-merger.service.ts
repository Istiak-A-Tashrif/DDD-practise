import { Result, Error } from '@building-blocks/domain';
import { JobSeekerProfile } from '../aggregates/job-seeker-profile.aggregate';
import { ParsedResumeData } from '../value-objects/parsed-resume-data.vo';
import { DateRange } from '../value-objects/date-range.vo';
import { SkillCategory, SkillTier } from '../entities/profile-skill.entity';
import { CanonicalSkillRef } from '../value-objects/canonical-skill-ref.vo';

export class ResumeToProfileMerger {
  public mergeSelectedFields(
    profile: JobSeekerProfile,
    parsed: ParsedResumeData,
    selectedFieldKeys: string[],
    skillMappings: Map<string, CanonicalSkillRef>
  ): Result<string[]> {
    const errors: string[] = [];

    for (const key of selectedFieldKeys) {
      if (key.startsWith('education.')) {
        const idx = parseInt(key.split('.')[1], 10);
        const item = parsed.education[idx]?.value;
        if (!item) continue;
        const period = DateRange.create(item.start, item.end);
        if (period.isFailure) {
          errors.push(period.error!.message);
          continue;
        }
        const r = profile.addEducation(item.degree, item.institution, period.value!, item.gpa);
        if (r.isFailure) errors.push(r.error!.message);
      } else if (key.startsWith('experience.')) {
        const idx = parseInt(key.split('.')[1], 10);
        const item = parsed.experience[idx]?.value;
        if (!item) continue;
        const period = DateRange.create(item.start, item.end);
        if (period.isFailure) {
          errors.push(period.error!.message);
          continue;
        }
        const r = profile.addExperience(
          item.company,
          item.role,
          period.value!,
          item.isCurrent ?? !item.end,
          item.responsibilities ?? ''
        );
        if (r.isFailure) errors.push(r.error!.message);
      } else if (key.startsWith('skill.')) {
        const idx = parseInt(key.split('.')[1], 10);
        const item = parsed.skills[idx]?.value;
        if (!item) continue;
        const label = item.label ?? item.rawLabel ?? 'unknown';
        const ref = skillMappings.get(label) ?? CanonicalSkillRef.create(label, label).value!;
        const r = profile.addSkill(ref, label, SkillCategory.Hard, SkillTier.Primary, 3);
        if (r.isFailure) errors.push(r.error!.message);
      }
    }

    if (errors.length > 0) {
      return Result.failure(new Error('E-MERGE-PARTIAL', errors.join('; ')));
    }
    return Result.success(errors);
  }
}
