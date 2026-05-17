import { Result } from '@building-blocks/domain';

export interface ProvisionedIdentity {
  userId: string;
}

export interface IIdentityProvisioningApi {
  provisionCredential(email: string, mobile: string, password: string, role: string): Promise<Result<ProvisionedIdentity>>;
}
