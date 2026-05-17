import { Entity, Result, Error } from '@building-blocks/domain';
import { FileReference } from '../value-objects/file-reference.vo';
import { VirusScanResult, VirusScanStatus } from '../value-objects/virus-scan-result.vo';

export enum DocumentKind { Certificate = 'Certificate', Portfolio = 'Portfolio', Reference = 'Reference' }

export class SupplementaryDocument extends Entity<string> {
  private constructor(
    id: string,
    public readonly file: FileReference,
    public readonly kind: DocumentKind,
    public readonly scanResult: VirusScanResult,
    public readonly uploadedOnUtc: Date
  ) {
    super(id);
  }

  public static create(id: string, file: FileReference, kind: DocumentKind, scanResult: VirusScanResult): Result<SupplementaryDocument> {
    if (scanResult.status !== VirusScanStatus.Clean) {
      return Result.failure(new Error('E-INVALID-DOCUMENT', 'Document must be clean from viruses.'));
    }
    return Result.success(new SupplementaryDocument(id, file, kind, scanResult, new Date()));
  }
}
