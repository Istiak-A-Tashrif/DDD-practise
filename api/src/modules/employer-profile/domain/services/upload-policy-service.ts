import { Result, Error } from '@building-blocks/domain';
import { FileReference, VirusScanResult, VirusScanStatus } from '../value-objects';

export class UploadPolicyService {
  private static readonly LOGO_MAX_SIZE = 5 * 1024 * 1024; // 5 MB
  private static readonly IMAGE_MAX_SIZE = 5 * 1024 * 1024; // 5 MB
  private static readonly DOC_MAX_SIZE = 10 * 1024 * 1024; // 10 MB

  private static readonly LOGO_ALLOWED_MIMES = ['image/png', 'image/jpeg'];
  private static readonly DOC_ALLOWED_MIMES = ['application/pdf', 'image/png', 'image/jpeg'];

  public static validateLogo(file: FileReference, scan: VirusScanResult): Result {
    if (scan.status !== VirusScanStatus.Clean) {
      return Result.failure(Error.create('E-UPLOAD-VIRUS', 'File is not clean or scan is pending'));
    }

    if (!this.LOGO_ALLOWED_MIMES.includes(file.mimeType)) {
      return Result.failure(Error.create('E-UPLOAD-INVALID-FORMAT', 'Invalid logo format. Only PNG and JPG are allowed.'));
    }

    if (file.sizeBytes > this.LOGO_MAX_SIZE) {
      return Result.failure(Error.create('E-UPLOAD-SIZE-EXCEEDED', 'Logo size exceeds 5 MB limit.'));
    }

    return Result.success();
  }

  public static validateCompanyImage(file: FileReference, scan: VirusScanResult, currentCount: number): Result {
    if (currentCount >= 5) {
      return Result.failure(Error.create('E-UPLOAD-LIMIT-EXCEEDED', 'Maximum of 5 company images allowed.'));
    }

    if (scan.status !== VirusScanStatus.Clean) {
      return Result.failure(Error.create('E-UPLOAD-VIRUS', 'File is not clean or scan is pending'));
    }

    if (!this.LOGO_ALLOWED_MIMES.includes(file.mimeType)) {
      return Result.failure(Error.create('E-UPLOAD-INVALID-FORMAT', 'Invalid image format. Only PNG and JPG are allowed.'));
    }

    if (file.sizeBytes > this.IMAGE_MAX_SIZE) {
      return Result.failure(Error.create('E-UPLOAD-SIZE-EXCEEDED', 'Image size exceeds 5 MB limit.'));
    }

    return Result.success();
  }

  public static validateSupplementaryDocument(file: FileReference, scan: VirusScanResult, currentCount: number): Result {
    if (currentCount >= 10) {
      return Result.failure(Error.create('E-UPLOAD-LIMIT-EXCEEDED', 'Maximum of 10 supplementary documents allowed.'));
    }

    if (scan.status !== VirusScanStatus.Clean) {
      return Result.failure(Error.create('E-UPLOAD-VIRUS', 'File is not clean or scan is pending'));
    }

    if (!this.DOC_ALLOWED_MIMES.includes(file.mimeType)) {
      return Result.failure(Error.create('E-UPLOAD-INVALID-FORMAT', 'Invalid document format. Only PDF, PNG and JPG are allowed.'));
    }

    if (file.sizeBytes > this.DOC_MAX_SIZE) {
      return Result.failure(Error.create('E-UPLOAD-SIZE-EXCEEDED', 'Document size exceeds 10 MB limit.'));
    }

    return Result.success();
  }
}
