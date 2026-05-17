import { AggregateRoot, Result, Error } from '@building-blocks/domain';
import { OtpChallengeId, UserAccountId } from './value-objects';
import { OtpPurpose, OtpStatus } from './enums';
import { OtpIssuedEvent, OtpVerifiedEvent } from './events/domain-events';

export class OtpChallenge extends AggregateRoot<OtpChallengeId> {
  private constructor(
    id: OtpChallengeId,
    public readonly userAccountId: UserAccountId,
    public readonly purpose: OtpPurpose,
    public readonly codeHash: string,
    public status: OtpStatus,
    public attemptCount: number,
    public readonly maxAttempts: number,
    public readonly issuedOnUtc: Date,
    public readonly expiresOnUtc: Date,
    public verifiedOnUtc: Date | null
  ) {
    super(id);
  }

  public static issue(
    userAccountId: UserAccountId,
    purpose: OtpPurpose,
    codeHash: string,
    ttlMinutes: number = 5,
    maxAttempts?: number
  ): OtpChallenge {
    const id = OtpChallengeId.generate();
    const resolvedMaxAttempts = maxAttempts ?? (purpose === OtpPurpose.Activation ? 5 : 3);
    const issuedOn = new Date();
    const expiresOn = new Date(issuedOn.getTime() + ttlMinutes * 60 * 1000);

    const challenge = new OtpChallenge(
      id,
      userAccountId,
      purpose,
      codeHash,
      OtpStatus.Issued,
      0,
      resolvedMaxAttempts,
      issuedOn,
      expiresOn,
      null
    );

    challenge.raise(new OtpIssuedEvent(id.value, userAccountId, purpose, codeHash));

    return challenge;
  }

  public static hydrate(
    id: OtpChallengeId,
    userAccountId: UserAccountId,
    purpose: OtpPurpose,
    codeHash: string,
    status: OtpStatus,
    attemptCount: number,
    maxAttempts: number,
    issuedOnUtc: Date,
    expiresOnUtc: Date,
    verifiedOnUtc: Date | null
  ): OtpChallenge {
    return new OtpChallenge(
      id,
      userAccountId,
      purpose,
      codeHash,
      status,
      attemptCount,
      maxAttempts,
      issuedOnUtc,
      expiresOnUtc,
      verifiedOnUtc
    );
  }

  public verify(submittedCodeHash: string, nowUtc: Date): Result {
    if (this.status !== OtpStatus.Issued) {
      return Result.failure(Error.create('E-OTP-INVALID', 'OTP challenge is not active'));
    }

    if (nowUtc > this.expiresOnUtc) {
      this.status = OtpStatus.Expired;
      return Result.failure(Error.create('E-OTP-EXPIRED', 'OTP has expired'));
    }

    if (this.codeHash !== submittedCodeHash) {
      this.attemptCount++;
      if (this.attemptCount >= this.maxAttempts) {
        this.status = OtpStatus.Locked;
        return Result.failure(Error.create('E-OTP-LOCKED', 'OTP challenge is locked due to too many failed attempts'));
      }
      return Result.failure(Error.create('E-OTP-INVALID', 'Invalid OTP code'));
    }

    this.status = OtpStatus.Verified;
    this.verifiedOnUtc = nowUtc;

    this.raise(new OtpVerifiedEvent(this.id.value, this.userAccountId));

    return Result.success();
  }

  public markExpired(): void {
    if (this.status === OtpStatus.Issued) {
      this.status = OtpStatus.Expired;
    }
  }
}
