import { Injectable } from '@nestjs/common';
import { Result } from '@building-blocks/domain';
import { 
  BreachCheckPort, 
  OtpDeliveryPort, 
  TotpProvider, 
  RateLimiterPort 
} from '../../application/ports';
import { RawPassword } from '../../domain';

@Injectable()
export class BreachCheckStubAdapter implements BreachCheckPort {
  private readonly _breachList = new Set<string>([
    'password123',
    'admin12345',
    '1234567890'
  ]);

  async isBreached(raw: RawPassword): Promise<boolean> {
    return this._breachList.has(raw.value);
  }
}

@Injectable()
export class OtpDeliveryStubAdapter implements OtpDeliveryPort {
  async send(destination: string, plaintextCode: string, purpose: string): Promise<Result> {
    console.log(
      `[STUB-OTP] Transport OTP to ${destination} [Purpose: ${purpose}] | Plaintext Code: [${plaintextCode}]`
    );
    return Result.success();
  }
}

@Injectable()
export class TotpProviderStubAdapter implements TotpProvider {
  async enroll(accountLabel: string): Promise<{ SecretRef: string; ProvisioningUri: string }> {
    const secret = `TOTP-SECRET-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    return {
      SecretRef: secret,
      ProvisioningUri: `otpauth://totp/Platform:${accountLabel}?secret=${secret}&issuer=Platform`
    };
  }

  async verify(secretRef: string, submittedCode: string): Promise<boolean> {
    // In local dev environments, we accept any valid 6-digit code (e.g. 123456)
    return /^\d{6}$/.test(submittedCode);
  }
}

@Injectable()
export class RateLimiterStubAdapter implements RateLimiterPort {
  private readonly _registry = new Map<string, { count: number; expiresAt: number }>();

  async tryConsume(key: string, maxInWindow: number, windowSeconds: number): Promise<boolean> {
    const now = Date.now();
    const record = this._registry.get(key);

    if (!record || record.expiresAt < now) {
      this._registry.set(key, {
        count: 1,
        expiresAt: now + windowSeconds * 1000
      });
      return true;
    }

    if (record.count >= maxInWindow) {
      return false;
    }

    record.count += 1;
    return true;
  }
}
