import { Id, Result, Error } from '@building-blocks/domain';
import { v4 as uuidv4, validate as uuidValidate } from 'uuid';

export class SessionId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<SessionId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid SessionId format'));
    }
    return Result.success(new SessionId(value));
  }

  public static generate(): SessionId {
    return new SessionId(uuidv4());
  }
}

export class TrustedDeviceId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<TrustedDeviceId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid TrustedDeviceId format'));
    }
    return Result.success(new TrustedDeviceId(value));
  }

  public static generate(): TrustedDeviceId {
    return new TrustedDeviceId(uuidv4());
  }
}

export class BackupCodeId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<BackupCodeId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid BackupCodeId format'));
    }
    return Result.success(new BackupCodeId(value));
  }

  public static generate(): BackupCodeId {
    return new BackupCodeId(uuidv4());
  }
}

export class PasswordResetTokenId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<PasswordResetTokenId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid PasswordResetTokenId format'));
    }
    return Result.success(new PasswordResetTokenId(value));
  }

  public static generate(): PasswordResetTokenId {
    return new PasswordResetTokenId(uuidv4());
  }
}

export class OtpChallengeId extends Id {
  private constructor(value: string) {
    super(value);
  }

  public static create(value: string): Result<OtpChallengeId> {
    if (!uuidValidate(value)) {
      return Result.failure(Error.create('INVALID_ID', 'Invalid OtpChallengeId format'));
    }
    return Result.success(new OtpChallengeId(value));
  }

  public static generate(): OtpChallengeId {
    return new OtpChallengeId(uuidv4());
  }
}
