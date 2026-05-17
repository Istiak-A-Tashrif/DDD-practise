import { ValueObject, Result, Error } from '@building-blocks/domain';
import { FileReference } from './file-reference.vo';

export class PublicSharingSettings extends ValueObject {
  private constructor(
    public readonly enabled: boolean,
    public readonly slug?: string,
    public readonly qrCodeRef?: FileReference
  ) {
    super();
  }

  public static create(enabled: boolean, slug?: string, qrCodeRef?: FileReference): Result<PublicSharingSettings> {
    if (enabled && !slug) {
      return Result.failure(new Error('E-INVALID-PUBLIC-SHARING', 'Slug must be present if public sharing is enabled.'));
    }
    if (!enabled && slug) {
      return Result.failure(new Error('E-INVALID-PUBLIC-SHARING', 'Slug must not be present if public sharing is disabled.'));
    }
    return Result.success(new PublicSharingSettings(enabled, slug, qrCodeRef));
  }
}
