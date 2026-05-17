import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RefreshAccessTokenCommand } from './refresh-access-token.command';
import { Result, Error } from '@building-blocks/domain';
import { Inject } from '@nestjs/common';
import { 
  UserAccountRepository, 
  UnitOfWork 
} from '../repositories';
import { JwtSigner } from '../ports';
import { AccessTokenSpec } from '../../domain';
import { AccountStatus } from '../../domain/enums';
import * as crypto from 'crypto';

export interface RefreshResult {
  AccessToken: string;
  RefreshToken: string;
}

@CommandHandler(RefreshAccessTokenCommand)
export class RefreshAccessTokenHandler implements ICommandHandler<RefreshAccessTokenCommand, Result<RefreshResult>> {
  constructor(
    @Inject('UserAccountRepository') private readonly accountRepo: UserAccountRepository,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork,
    @Inject('JwtSigner') private readonly jwtSigner: JwtSigner
  ) {}

  async execute(command: RefreshAccessTokenCommand): Promise<Result<RefreshResult>> {
    const hash = crypto.createHash('sha256').update(command.refreshToken).digest('hex');

    const account = await this.accountRepo.getBySessionRefreshTokenHash(hash);
    if (!account) {
      return Result.failure(
        Error.create('E-AUTH-INVALID', 'Invalid refresh token')
      );
    }

    if (account.status !== AccountStatus.Active) {
      return Result.failure(
        Error.create('E-AUTH-INVALID', 'Account is not active')
      );
    }

    const now = new Date();
    if (account.lockState.isLocked && account.lockState.lockedUntilUtc && now < account.lockState.lockedUntilUtc) {
      return Result.failure(
        Error.create('E-AUTH-LOCKED', 'Account is currently locked')
      );
    }

    const session = account.sessions.find(s => s.refreshTokenHash === hash);
    if (!session) {
      return Result.failure(
        Error.create('E-AUTH-INVALID', 'Session not found')
      );
    }

    // Default inactivity timeout is 1 hour (60 minutes)
    if (session.isExpired(now, 60)) {
      session.revoke(now);
      account.updatedOnUtc = now;
      await this.accountRepo.update(account);
      await this.unitOfWork.saveChanges();
      return Result.failure(
        Error.create('E-AUTH-SESSION-EXPIRED', 'Session has expired due to inactivity or absolute TTL')
      );
    }

    // Rotate Refresh Token
    const { RefreshToken, RefreshTokenHash } = await this.jwtSigner.issueRefreshToken();
    
    session.refreshTokenHash = RefreshTokenHash;
    session.touch(now);
    account.updatedOnUtc = now;

    // Issue new Access Token
    const tokenExpires = new Date(now.getTime() + 1 * 60 * 60 * 1000);
    const spec = AccessTokenSpec.create(
      account.id.value,
      account.role,
      account.permissions,
      [],
      session.id.value,
      tokenExpires
    ).value;

    const accessToken = await this.jwtSigner.signAccessToken(spec);

    await this.accountRepo.update(account);
    await this.unitOfWork.saveChanges();

    return Result.success({
      AccessToken: accessToken,
      RefreshToken: RefreshToken
    });
  }
}
