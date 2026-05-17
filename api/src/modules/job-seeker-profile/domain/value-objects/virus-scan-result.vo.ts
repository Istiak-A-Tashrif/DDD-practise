import { ValueObject } from '@building-blocks/domain';

export enum VirusScanStatus {
  Pending = 'Pending',
  Clean = 'Clean',
  Infected = 'Infected'
}

export class VirusScanResult extends ValueObject {
  constructor(
    public readonly status: VirusScanStatus,
    public readonly scannedOnUtc?: Date
  ) {
    super();
  }
}
