import { UserRole } from '../enums';

export class PermissionResolver {
  private static readonly RolePermissions: Record<UserRole, string[]> = {
    [UserRole.JobSeeker]: ['profile:self', 'applications:self', 'search:read'],
    [UserRole.Employer]: ['employer:self', 'jobs:write', 'applications:read', 'candidates:read'],
    [UserRole.ThirdPartyPortal]: ['integrations:read', 'jobs:write'],
    [UserRole.MoLAdministrator]: [
      'users:manage',
      'jobs:moderate',
      'taxonomy:manage',
      'reports:read',
      'profile:self',
      'applications:self',
      'search:read',
      'employer:self',
      'jobs:write',
      'applications:read',
      'candidates:read',
      'integrations:read',
    ],
  };

  public static resolve(role: UserRole, explicitGrants: string[] = []): string[] {
    const base = this.RolePermissions[role] ?? [];
    const unique = new Set([...base, ...explicitGrants]);
    return Array.from(unique);
  }
}
