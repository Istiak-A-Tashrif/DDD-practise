import { Entity } from '@building-blocks/domain';
import { SessionId, DeviceFingerprint } from '../value-objects';

export class Session extends Entity<SessionId> {
  private constructor(
    id: SessionId,
    public readonly channel: string,
    public readonly deviceFingerprint: DeviceFingerprint,
    public refreshTokenHash: string,
    public readonly issuedOnUtc: Date,
    public lastSeenUtc: Date,
    public expiresOnUtc: Date,
    public revokedOnUtc: Date | null
  ) {
    super(id);
  }

  public static create(
    id: SessionId,
    channel: string,
    deviceFingerprint: DeviceFingerprint,
    refreshTokenHash: string,
    issuedOnUtc: Date,
    expiresOnUtc: Date
  ): Session {
    return new Session(
      id,
      channel,
      deviceFingerprint,
      refreshTokenHash,
      issuedOnUtc,
      issuedOnUtc,
      expiresOnUtc,
      null
    );
  }

  public static hydrate(
    id: SessionId,
    channel: string,
    deviceFingerprint: DeviceFingerprint,
    refreshTokenHash: string,
    issuedOnUtc: Date,
    lastSeenUtc: Date,
    expiresOnUtc: Date,
    revokedOnUtc: Date | null
  ): Session {
    return new Session(
      id,
      channel,
      deviceFingerprint,
      refreshTokenHash,
      issuedOnUtc,
      lastSeenUtc,
      expiresOnUtc,
      revokedOnUtc
    );
  }

  public touch(nowUtc: Date): void {
    this.lastSeenUtc = nowUtc;
  }

  public revoke(nowUtc: Date): void {
    if (!this.revokedOnUtc) {
      this.revokedOnUtc = nowUtc;
    }
  }

  public get isRevoked(): boolean {
    return this.revokedOnUtc !== null;
  }

  public isExpired(nowUtc: Date, inactivityTimeoutMinutes: number): boolean {
    if (this.isRevoked) {
      return true;
    }

    if (nowUtc > this.expiresOnUtc) {
      return true;
    }

    const inactivityLimit = inactivityTimeoutMinutes * 60 * 1000;
    if (nowUtc.getTime() - this.lastSeenUtc.getTime() > inactivityLimit) {
      return true;
    }

    return false;
  }
}
