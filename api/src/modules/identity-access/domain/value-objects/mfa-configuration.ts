import { ValueObject, Result, Error } from '@building-blocks/domain';

export class MfaConfiguration extends ValueObject {
  private constructor(
    public readonly enabled: boolean,
    public readonly method: string,
    public readonly secretRef: string | null
  ) {
    super();
  }

  public static create(
    enabled: boolean,
    method: string,
    secretRef: string | null
  ): Result<MfaConfiguration> {
    if (!method || !['Totp', 'SmsOtp', 'None'].includes(method)) {
      return Result.failure(Error.create('INVALID_MFA_METHOD', 'Invalid MFA method'));
    }
    if (enabled && (method === 'None' || !secretRef)) {
      return Result.failure(
        Error.create('INVALID_MFA_CONFIGURATION', 'MFA configuration requires method and secretRef when enabled')
      );
    }
    if (!enabled && (method !== 'None' || secretRef !== null)) {
      return Result.failure(
        Error.create('INVALID_MFA_CONFIGURATION', 'MFA configuration must be disabled with None method and null secretRef')
      );
    }
    return Result.success(new MfaConfiguration(enabled, method, secretRef));
  }

  public static disabled(): MfaConfiguration {
    return new MfaConfiguration(false, 'None', null);
  }
}
