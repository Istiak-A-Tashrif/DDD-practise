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

  public static create(storageKey: string, originalFileName: string, mimeType: string, sizeBytes: number): Result<FileReference> {
    if (sizeBytes <= 0) {
      return Result.failure(new Error('E-INVALID-FILE', 'File size must be greater than 0.'));
    }
    return Result.success(new FileReference(storageKey, originalFileName, mimeType, sizeBytes));
  }
}
