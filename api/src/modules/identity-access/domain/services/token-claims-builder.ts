import { Result } from '@building-blocks/domain';
import { AccessTokenSpec } from '../value-objects/access-token-spec';
import { UserRole } from '../enums';

export class TokenClaimsBuilder {
  public static buildAccessToken(
    subject: string,
    role: UserRole,
    permissions: string[],
    scopes: string[],
    sessionId: string,
    expiresOnUtc: Date
  ): Result<AccessTokenSpec> {
    return AccessTokenSpec.create(subject, role, permissions, scopes, sessionId, expiresOnUtc);
  }
}
