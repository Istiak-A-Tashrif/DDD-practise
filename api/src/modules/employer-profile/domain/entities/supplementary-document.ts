import { Entity } from '@building-blocks/domain';
import { SupplementaryDocumentId, FileReference, VirusScanResult } from '../value-objects';

export enum DocumentKind {
  RegistrationCertificate = 'RegistrationCertificate',
  VatCertificate = 'VatCertificate',
  Other = 'Other'
}

export class SupplementaryDocument extends Entity<SupplementaryDocumentId> {
  private constructor(
    id: SupplementaryDocumentId,
    public readonly file: FileReference,
    public readonly kind: DocumentKind,
    public readonly scanResult: VirusScanResult,
    public readonly uploadedOnUtc: Date
  ) {
    super(id);
  }

  public static create(
    id: SupplementaryDocumentId,
    file: FileReference,
    kind: DocumentKind,
    scanResult: VirusScanResult,
    uploadedOnUtc: Date
  ): SupplementaryDocument {
    return new SupplementaryDocument(id, file, kind, scanResult, uploadedOnUtc);
  }
}
