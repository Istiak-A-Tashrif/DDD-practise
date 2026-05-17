import { ValueObject, Result, Error } from '@building-blocks/domain';

export enum VirusScanStatus {
  Pending = 'Pending',
  Clean = 'Clean',
  Infected = 'Infected'
}

export class VirusScanResult extends ValueObject {
  private constructor(
    public readonly status: VirusScanStatus,
    public readonly scannedOnUtc: Date | null
  ) {
    super();
  }

  public static create(status: string, scannedOnUtc?: Date): Result<VirusScanResult> {
    if (!Object.values(VirusScanStatus).includes(status as VirusScanStatus)) {
      return Result.failure(Error.create('INVALID_SCAN_STATUS', 'Invalid virus scan status'));
    }

    return Result.success(new VirusScanResult(status as VirusScanStatus, scannedOnUtc ?? null));
  }

  public static pending(): VirusScanResult {
    return new VirusScanResult(VirusScanStatus.Pending, null);
  }

  public static clean(at: Date): VirusScanResult {
    return new VirusScanResult(VirusScanStatus.Clean, at);
  }

  public static infected(at: Date): VirusScanResult {
    return new VirusScanResult(VirusScanStatus.Infected, at);
  }
}
