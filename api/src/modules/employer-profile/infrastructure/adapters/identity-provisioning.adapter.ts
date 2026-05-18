import { Inject, Injectable } from '@nestjs/common';
import { Result } from '@building-blocks/domain';
import { IdentityProvisioningApi, IdentityProvisioningApiToken } from '../../../identity-access/contracts';
import { IdentityProvisioningApi as EmployerIdentityPort } from '../../application/ports';

@Injectable()
export class IdentityProvisioningAdapter implements EmployerIdentityPort {
  constructor(
    @Inject(IdentityProvisioningApiToken) private readonly api: IdentityProvisioningApi
  ) {}

  async provisionCredential(
    email: string,
    mobile: string,
    password: string,
    role: string
  ): Promise<Result<{ userId: string }>> {
    const result = await this.api.ProvisionCredential(email, mobile, password, role);
    if (result.isFailure) return Result.failure(result.error!);
    const v = result.value as { UserId: string };
    return Result.success({ userId: v.UserId });
  }
}
