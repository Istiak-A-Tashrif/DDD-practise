import { Result } from '@building-blocks/domain';
import { Injectable } from '@nestjs/common';
import { IIdentityProvisioningApi, ProvisionedIdentity } from '../../application/ports/identity-provisioning.port';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class IdentityProvisioningApiStub implements IIdentityProvisioningApi {
  async provisionCredential(email: string, mobile: string, password: string, role: string): Promise<Result<ProvisionedIdentity>> {
    // Simulate successful provisioning
    return Result.success({ userId: uuidv4() });
  }
}
