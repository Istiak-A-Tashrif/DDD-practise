import { Result } from '@building-blocks/domain';
import { RawPassword, PasswordHash, AccessTokenSpec } from '../../domain';

export interface PasswordHasher {
  hash(raw: RawPassword): Promise<PasswordHash>;
  verify(raw: RawPassword, stored: PasswordHash): Promise<boolean>;
}

export interface BreachCheckPort {
  isBreached(raw: RawPassword): Promise<boolean>;
}

export interface JwtSigner {
  signAccessToken(spec: AccessTokenSpec): Promise<string>;
  issueRefreshToken(): Promise<{ RefreshToken: string; RefreshTokenHash: string }>;
  validateSignature(token: string): Promise<boolean>;
}

export interface OtpDeliveryPort {
  send(destination: string, plaintextCode: string, purpose: string): Promise<Result>;
}

export interface TotpProvider {
  enroll(accountLabel: string): Promise<{ SecretRef: string; ProvisioningUri: string }>;
  verify(secretRef: string, submittedCode: string): Promise<boolean>;
}

export interface RateLimiterPort {
  tryConsume(key: string, maxInWindow: number, windowSeconds: number): Promise<boolean>;
}

export const PasswordHasherToken = Symbol('PasswordHasher');
export const BreachCheckPortToken = Symbol('BreachCheckPort');
export const JwtSignerToken = Symbol('JwtSigner');
export const OtpDeliveryPortToken = Symbol('OtpDeliveryPort');
export const TotpProviderToken = Symbol('TotpProvider');
export const RateLimiterPortToken = Symbol('RateLimiterPort');
