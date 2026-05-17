import { Result } from '@building-blocks/domain';
import { JobSeekerProfile } from '../aggregates/job-seeker-profile.aggregate';
import { CompletenessScore } from '../value-objects/completeness-score.vo';

export class ProfileCompletenessCalculator {
  public calculate(profile: JobSeekerProfile): Result<CompletenessScore> {
    let percentage = 30; // L1 (30%) - Always present on active profiles
    const missingSections: string[] = [];

    // L2 (50%) - education, experience, skill, preferences, current address
    const l2Parts = {
      education: profile.education.length > 0,
      experience: profile.experience.length > 0,
      skill: profile.skills.length > 0,
      preferences: profile.preferences !== null,
      address: profile.currentAddress !== null
    };

    if (l2Parts.education) percentage += 10; else missingSections.push('Education');
    if (l2Parts.experience) percentage += 10; else missingSections.push('Experience');
    if (l2Parts.skill) percentage += 10; else missingSections.push('Skills');
    if (l2Parts.preferences) percentage += 10; else missingSections.push('Job Preferences');
    if (l2Parts.address) percentage += 10; else missingSections.push('Current Address');

    // L3 (10%)
    if (profile.documents.length > 0) percentage += 10; else missingSections.push('Supplementary Documents');

    // Resume (10%)
    if (profile.hasActiveResume) percentage += 10; else missingSections.push('Resume');

    return CompletenessScore.create(percentage, missingSections);
  }
}
