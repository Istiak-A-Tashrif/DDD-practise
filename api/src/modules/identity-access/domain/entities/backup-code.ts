import { Entity } from '@building-blocks/domain';
import { BackupCodeId } from '../value-objects';

export class BackupCode extends Entity<BackupCodeId> {
  private constructor(
    id: BackupCodeId,
    public readonly codeHash: string,
    public usedOnUtc: Date | null
  ) {
    super(id);
  }

  public static create(id: BackupCodeId, codeHash: string): BackupCode {
    return new BackupCode(id, codeHash, null);
  }

  public static hydrate(id: BackupCodeId, codeHash: string, usedOnUtc: Date | null): BackupCode {
    return new BackupCode(id, codeHash, usedOnUtc);
  }

  public get isUsed(): boolean {
    return this.usedOnUtc !== null;
  }

  public redeem(nowUtc: Date): void {
    if (!this.isUsed) {
      this.usedOnUtc = nowUtc;
    }
  }
}
