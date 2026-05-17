import { Injectable, Inject } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { Result, Error } from '@building-blocks/domain';
import { 
  IdentityProvisioningApi, 
  ProvisionedIdentity, 
  TokenValidationApi, 
  ValidatedPrincipal 
} from '../../contracts';
import { ProvisionCredentialCommand } from '../../application/commands/provision-credential.command';
import { JwtSigner } from '../../application/ports';
import { UserAccountRepository } from '../../application/repositories';
import { UserAccountId } from '../../domain';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class IdentityProvisioningApiImpl implements IdentityProvisioningApi {
  constructor(private readonly commandBus: CommandBus) {}

  async ProvisionCredential(
    email: string,
    mobile: string,
    password: string,
    role: string
  ): Promise<Result<ProvisionedIdentity>> {
    return this.commandBus.execute(
      new ProvisionCredentialCommand(email, mobile, password, role)
    );
  }
}

@Injectable()
export class TokenValidationApiImpl implements TokenValidationApi {
  constructor(
    @Inject('JwtSigner') private readonly jwtSigner: JwtSigner,
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository
  ) {}

  async Validate(accessToken: string): Promise<Result<ValidatedPrincipal>> {
    const isValidSignature = await this.jwtSigner.validateSignature(accessToken);
    if (!isValidSignature) {
      return Result.failure(
        Error.create('E-AUTH-INVALID-SIGNATURE', 'Token signature is invalid')
      );
    }

    const decoded = jwt.decode(accessToken) as any;
    if (!decoded || !decoded.sub || !decoded.sessionId) {
      return Result.failure(
        Error.create('E-AUTH-MALFORMED-TOKEN', 'Token claims are malformed')
      );
    }

    const userId = decoded.sub;
    const sessionId = decoded.sessionId;

    const account = await this.accountRepo.getById(UserAccountId.create(userId).value);
    if (!account) {
      return Result.failure(
        Error.create('E-AUTH-ACCOUNT-NOT-FOUND', 'User account not found')
      );
    }

    if (account.status !== 'Active') {
      return Result.failure(
        Error.create(
          'E-AUTH-ACCOUNT-INACTIVE',
          `User account is not active. Status: ${account.status}`
        )
      );
    }

    const session = account.sessions.find(s => s.id.value === sessionId);
    if (!session) {
      return Result.failure(
        Error.create('E-AUTH-SESSION-NOT-FOUND', 'Active session not found')
      );
    }

    if (session.revokedOnUtc !== null || session.expiresOnUtc < new Date()) {
      return Result.failure(
        Error.create('E-AUTH-SESSION-REVOKED', 'Session has been revoked or expired')
      );
    }

    return Result.success({
      UserId: account.id.value,
      Role: account.role,
      Permissions: account.permissions,
      SessionId: session.id.value
    });
  }
}
