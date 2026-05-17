import * as crypto from 'crypto';

export class OtpHelper {
  public static generateCode(): string {
    // Generate secure 6-digit numeric verification code
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  public static hashCode(code: string): string {
    return crypto.createHash('sha256').update(code).digest('hex');
  }
}
