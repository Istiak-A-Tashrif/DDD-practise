import { Entity } from '@building-blocks/domain';
import { PasswordResetTokenId } from '../value-objects';

export class PasswordResetToken extends Entity<PasswordResetTokenId> {
  private constructor(
    id: PasswordResetTokenId,
    public readonly tokenHash: string,
    public readonly issuedOnUtc: Date,
    public readonly expiresOnUtc: Date,
    public usedOnUtc: Date | null
  ) {
    super(id);
  }

  public static create(
    id: PasswordResetTokenId,
    tokenHash: string,
    issuedOnUtc: Date,
    expiresOnUtc: Date
  ): PasswordResetToken {
    return new PasswordResetToken(id, tokenHash, issuedOnUtc, expiresOnUtc, null);
  }

  public static hydrate(
    id: PasswordResetTokenId,
    tokenHash: string,
    issuedOnUtc: Date,
    expiresOnUtc: Date,
    usedOnUtc: Date | null
  ): PasswordResetToken {
    return new PasswordResetToken(id, tokenHash, issuedOnUtc, expiresOnUtc, usedOnUtc);
  }

  public get isUsed(): boolean {
    return this.usedOnUtc !== null;
  }

  public isExpired(nowUtc: Date): boolean {
    return nowUtc > this.expiresOnUtc;
  }

  public use(nowUtc: Date): void {
    if (!this.isUsed) {
      this.usedOnUtc = nowUtc;
    }
  }

  public isValid(nowUtc: Date): boolean {
    return !this.isUsed && !this.isExpired(nowUtc);
  }
}
