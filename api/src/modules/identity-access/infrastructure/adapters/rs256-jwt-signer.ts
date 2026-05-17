import { Injectable } from '@nestjs/common';
import { JwtSigner } from '../../application/ports';
import { AccessTokenSpec } from '../../domain';
import * as jwt from 'jsonwebtoken';
import * as crypto from 'crypto';

@Injectable()
export class RS256JwtSigner implements JwtSigner {
  private readonly _privateKey: string;
  private readonly _publicKey: string;

  constructor() {
    const envPrivate = process.env.JWT_PRIVATE_KEY;
    const envPublic = process.env.JWT_PUBLIC_KEY;

    if (envPrivate && envPublic) {
      this._privateKey = envPrivate.replace(/\\n/g, '\n');
      this._publicKey = envPublic.replace(/\\n/g, '\n');
    } else {
      // Auto-generate safe development RS256 keys on start
      const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
      });
      this._privateKey = privateKey;
      this._publicKey = publicKey;
    }
  }

  async signAccessToken(spec: AccessTokenSpec): Promise<string> {
    const claims = {
      sub: spec.subject,
      role: spec.role,
      permissions: spec.permissions,
      scopes: spec.scopes,
      sessionId: spec.sessionId
    };

    const secondsUntilExpiry = Math.max(
      0,
      Math.floor((spec.expiresOnUtc.getTime() - Date.now()) / 1000)
    );

    return jwt.sign(claims, this._privateKey, {
      algorithm: 'RS256',
      expiresIn: secondsUntilExpiry
    });
  }

  async issueRefreshToken(): Promise<{ RefreshToken: string; RefreshTokenHash: string }> {
    const token = crypto.randomBytes(32).toString('hex');
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    return {
      RefreshToken: token,
      RefreshTokenHash: hash
    };
  }

  async validateSignature(token: string): Promise<boolean> {
    try {
      jwt.verify(token, this._publicKey, { algorithms: ['RS256'] });
      return true;
    } catch {
      return false;
    }
  }
}
