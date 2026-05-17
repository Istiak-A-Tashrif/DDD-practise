import { Entity } from '@building-blocks/domain';
import { TrustedDeviceId, DeviceFingerprint } from '../value-objects';

export class TrustedDevice extends Entity<TrustedDeviceId> {
  private constructor(
    id: TrustedDeviceId,
    public readonly deviceFingerprint: DeviceFingerprint,
    public readonly label: string,
    public readonly trustedUntilUtc: Date
  ) {
    super(id);
  }

  public static create(
    id: TrustedDeviceId,
    deviceFingerprint: DeviceFingerprint,
    label: string,
    trustedUntilUtc: Date
  ): TrustedDevice {
    return new TrustedDevice(id, deviceFingerprint, label, trustedUntilUtc);
  }

  public isExpired(nowUtc: Date): boolean {
    return nowUtc > this.trustedUntilUtc;
  }
}
