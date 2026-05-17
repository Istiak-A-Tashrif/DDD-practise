import { ValueObject, Result, Error } from '@building-blocks/domain';

export class AccessTokenSpec extends ValueObject {
  private constructor(
    public readonly subject: string,
    public readonly role: string,
    public readonly permissions: string[],
    public readonly scopes: string[],
    public readonly sessionId: string,
    public readonly expiresOnUtc: Date
  ) {
    super();
  }

  public static create(
    subject: string,
    role: string,
    permissions: string[],
    scopes: string[],
    sessionId: string,
    expiresOnUtc: Date
  ): Result<AccessTokenSpec> {
    if (!subject) {
      return Result.failure(Error.create('INVALID_ACCESS_TOKEN_SPEC', 'Subject is required'));
    }
    if (!role) {
      return Result.failure(Error.create('INVALID_ACCESS_TOKEN_SPEC', 'Role is required'));
    }
    if (!sessionId) {
      return Result.failure(Error.create('INVALID_ACCESS_TOKEN_SPEC', 'SessionId is required'));
    }
    if (!expiresOnUtc || expiresOnUtc <= new Date()) {
      return Result.failure(Error.create('INVALID_ACCESS_TOKEN_SPEC', 'Expiry date must be in the future'));
    }
    return Result.success(new AccessTokenSpec(subject, role, permissions, scopes, sessionId, expiresOnUtc));
  }
}
