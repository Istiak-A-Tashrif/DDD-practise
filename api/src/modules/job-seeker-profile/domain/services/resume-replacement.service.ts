import { Result } from '@building-blocks/domain';
import { Resume } from '../aggregates/resume.aggregate';

export class ResumeReplacementService {
  public replace(existing: Resume | null, incoming: Resume): Result<void> {
    if (existing) {
      // Mark existing as superseded via some property not yet defined on the aggregate (needs to be added)
      // Since it's not explicitly in the aggregate shape but mentioned in invariants:
      (existing as any).isSuperseded = true; 
    }
    return Result.success();
  }
}
