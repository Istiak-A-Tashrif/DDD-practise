import { ValueObject, Result, Error } from '@building-blocks/domain';

export class LockState extends ValueObject {
  private constructor(
    public readonly isLocked: boolean,
    public readonly lockedUntilUtc: Date | null,
    public readonly failedLoginCount: number,
    public readonly failedOtpCount: number
  ) {
    super();
  }

  public static create(
    isLocked: boolean,
    lockedUntilUtc: Date | null,
    failedLoginCount: number,
    failedOtpCount: number
  ): Result<LockState> {
    if (failedLoginCount < 0) {
      return Result.failure(Error.create('INVALID_LOCK_STATE', 'Failed login count cannot be negative'));
    }
    if (failedOtpCount < 0) {
      return Result.failure(Error.create('INVALID_LOCK_STATE', 'Failed OTP count cannot be negative'));
    }
    if (isLocked && !lockedUntilUtc) {
      return Result.failure(Error.create('INVALID_LOCK_STATE', 'Lock duration must be specified if locked'));
    }
    return Result.success(new LockState(isLocked, lockedUntilUtc, failedLoginCount, failedOtpCount));
  }

  public static initial(): LockState {
    return new LockState(false, null, 0, 0);
  }

  public incrementFailedLogin(): LockState {
    return new LockState(
      this.isLocked,
      this.lockedUntilUtc,
      this.failedLoginCount + 1,
      this.failedOtpCount
    );
  }

  public incrementFailedOtp(maxAttempts: number, lockDurationMinutes: number): LockState {
    const newFailedOtpCount = this.failedOtpCount + 1;
    if (newFailedOtpCount >= maxAttempts) {
      const lockedUntil = new Date(Date.now() + lockDurationMinutes * 60 * 1000);
      return new LockState(true, lockedUntil, this.failedLoginCount, newFailedOtpCount);
    }
    return new LockState(false, null, this.failedLoginCount, newFailedOtpCount);
  }

  public lock(durationMinutes: number): LockState {
    const lockedUntil = new Date(Date.now() + durationMinutes * 60 * 1000);
    return new LockState(true, lockedUntil, this.failedLoginCount, this.failedOtpCount);
  }

  public checkUnlock(now: Date): LockState {
    if (this.isLocked && this.lockedUntilUtc && now > this.lockedUntilUtc) {
      return LockState.initial();
    }
    return this;
  }

  public reset(): LockState {
    return LockState.initial();
  }
}
