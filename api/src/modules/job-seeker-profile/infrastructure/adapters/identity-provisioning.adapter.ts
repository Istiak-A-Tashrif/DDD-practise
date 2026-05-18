import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@building-blocks/domain';
import {
  IdentityProvisioningApi,
  IdentityProvisioningApiToken,
  ProvisionedIdentity,
} from '../../../identity-access/contracts';
import { IIdentityProvisioningApi, ProvisionedIdentity as LocalProvisioned } from '../../application/ports/identity-provisioning.port';

@Injectable()
export class IdentityProvisioningAdapter implements IIdentityProvisioningApi {
  constructor(
    @Inject(IdentityProvisioningApiToken) private readonly api: IdentityProvisioningApi
  ) {}

  async provisionCredential(
    email: string,
    mobile: string,
    password: string,
    role: string
  ): Promise<Result<LocalProvisioned>> {
    const result = await this.api.ProvisionCredential(email, mobile, password, role);
    if (result.isFailure) return Result.failure(result.error!);
    const value = result.value as ProvisionedIdentity & { UserId?: string };
    const userId = (value as any).UserId ?? value.UserId;
    return Result.success({ userId });
  }
}
