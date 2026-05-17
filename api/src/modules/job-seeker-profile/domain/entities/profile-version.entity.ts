import { Entity, Result } from '@building-blocks/domain';

export enum HistoryAction { Edited = 'Edited', Restored = 'Restored' }

export class ProfileVersion extends Entity<string> {
  private constructor(
    id: string,
    public readonly snapshotJson: string,
    public readonly changedFields: string[],
    public readonly action: HistoryAction,
    public readonly createdOnUtc: Date
  ) {
    super(id);
  }

  public static create(id: string, snapshotJson: string, changedFields: string[], action: HistoryAction): Result<ProfileVersion> {
    return Result.success(new ProfileVersion(id, snapshotJson, changedFields, action, new Date()));
  }
}
