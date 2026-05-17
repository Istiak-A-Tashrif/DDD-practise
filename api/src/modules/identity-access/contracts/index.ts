import { Result } from '@building-blocks/domain';

export interface ProvisionedIdentity {
  UserId: string;
}

export interface IdentityProvisioningApi {
  ProvisionCredential(
    email: string,
    mobile: string,
    password: string,
    role: string
  ): Promise<Result<ProvisionedIdentity>>;
}

export interface ValidatedPrincipal {
  UserId: string;
  Role: string;
  Permissions: string[];
  SessionId: string;
}

export interface TokenValidationApi {
  Validate(accessToken: string): Promise<Result<ValidatedPrincipal>>;
}
export const IdentityProvisioningApiToken = Symbol('IdentityProvisioningApi');
export const TokenValidationApiToken = Symbol('TokenValidationApi');
export * from './integration-events';
