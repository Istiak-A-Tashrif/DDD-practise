import { ValueObject, Result, Error } from '@building-blocks/domain';

export class DeviceFingerprint extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string): Result<DeviceFingerprint> {
    if (!value || value.trim().length === 0) {
      return Result.failure(Error.create('INVALID_DEVICE_FINGERPRINT', 'Device fingerprint cannot be empty'));
    }
    return Result.success(new DeviceFingerprint(value.trim()));
  }
}
