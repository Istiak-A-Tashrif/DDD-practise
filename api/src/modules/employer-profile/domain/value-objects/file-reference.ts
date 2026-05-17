import { ValueObject, Result, Error } from '@building-blocks/domain';

export class FileReference extends ValueObject {
  private constructor(
    public readonly storageKey: string,
    public readonly originalFileName: string,
    public readonly mimeType: string,
    public readonly sizeBytes: number
  ) {
    super();
  }

  public static create(
    storageKey: string,
    originalFileName: string,
    mimeType: string,
    sizeBytes: number
  ): Result<FileReference> {
    if (!storageKey) return Result.failure(Error.create('INVALID_FILE_REFERENCE', 'Storage key is required'));
    if (!originalFileName) return Result.failure(Error.create('INVALID_FILE_REFERENCE', 'Original file name is required'));
    if (!mimeType) return Result.failure(Error.create('INVALID_FILE_REFERENCE', 'Mime type is required'));
    if (sizeBytes <= 0) return Result.failure(Error.create('INVALID_FILE_REFERENCE', 'File size must be greater than 0'));

    return Result.success(new FileReference(storageKey, originalFileName, mimeType, sizeBytes));
  }
}
