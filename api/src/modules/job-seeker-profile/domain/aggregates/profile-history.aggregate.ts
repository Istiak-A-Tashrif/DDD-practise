import { AggregateRoot, Result } from '@building-blocks/domain';
import { ProfileVersion, HistoryAction } from '../entities/profile-version.entity';
import { ProfileRestored } from '../events/domain-events';
import { v4 as uuidv4 } from 'uuid';

export class ProfileHistory extends AggregateRoot<string> {
  private constructor(
    id: string,
    public readonly jobSeekerProfileId: string,
    public readonly versions: ProfileVersion[]
  ) {
    super(id);
  }

  public static start(id: string, jobSeekerProfileId: string): Result<ProfileHistory> {
    return Result.success(new ProfileHistory(id, jobSeekerProfileId, []));
  }

  public appendEdit(snapshotJson: string, changedFields: string[]): void {
    const versionResult = ProfileVersion.create(uuidv4(), snapshotJson, changedFields, HistoryAction.Edited);
    this.versions.push(versionResult.value);
  }

  public appendRestore(snapshotJson: string, restoredFromVersionId: string): void {
    const versionResult = ProfileVersion.create(uuidv4(), snapshotJson, [], HistoryAction.Restored);
    this.versions.push(versionResult.value);
    this.raise(new ProfileRestored(this.id, restoredFromVersionId));
  }

  public purgeOlderThan(cutoffUtc: Date): void {
    // Modify in place or filter
    const indexToKeep = this.versions.findIndex(v => v.createdOnUtc >= cutoffUtc);
    if (indexToKeep > 0) {
      this.versions.splice(0, indexToKeep);
    }
  }
}
