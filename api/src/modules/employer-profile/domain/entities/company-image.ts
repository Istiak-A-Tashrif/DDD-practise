import { Entity } from '@building-blocks/domain';
import { CompanyImageId, FileReference, VirusScanResult } from '../value-objects';

export class CompanyImage extends Entity<CompanyImageId> {
  private constructor(
    id: CompanyImageId,
    public readonly file: FileReference,
    public readonly scanResult: VirusScanResult,
    public readonly uploadedOnUtc: Date
  ) {
    super(id);
  }

  public static create(
    id: CompanyImageId,
    file: FileReference,
    scanResult: VirusScanResult,
    uploadedOnUtc: Date
  ): CompanyImage {
    return new CompanyImage(id, file, scanResult, uploadedOnUtc);
  }
}
