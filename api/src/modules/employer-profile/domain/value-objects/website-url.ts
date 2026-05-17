import { ValueObject, Result, Error } from '@building-blocks/domain';

export class WebsiteUrl extends ValueObject {
  private constructor(public readonly value: string) {
    super();
  }

  public static create(value: string): Result<WebsiteUrl> {
    if (!value || value.trim().length === 0) {
      return Result.failure(Error.create('INVALID_WEBSITE_URL', 'Website URL cannot be empty'));
    }

    try {
      const url = new URL(value);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return Result.failure(Error.create('INVALID_WEBSITE_URL', 'Website URL must use http or https protocol'));
      }
      return Result.success(new WebsiteUrl(url.toString()));
    } catch (e) {
      return Result.failure(Error.create('INVALID_WEBSITE_URL', 'Invalid website URL format'));
    }
  }
}
