import { OtpChallenge } from '../otp-challenge';
import { UserAccountId } from '../value-objects';
import { OtpPurpose, OtpStatus } from '../enums';

describe('OtpChallenge Aggregate', () => {
  const userId = UserAccountId.generate();
  const codeHash = 'hashedotp123';

  it('should issue an OtpChallenge successfully', () => {
    const challenge = OtpChallenge.issue(userId, OtpPurpose.Activation, codeHash, 5);

    expect(challenge.userAccountId.value).toBe(userId.value);
    expect(challenge.purpose).toBe(OtpPurpose.Activation);
    expect(challenge.codeHash).toBe(codeHash);
    expect(challenge.status).toBe(OtpStatus.Issued);
    expect(challenge.attemptCount).toBe(0);
    expect(challenge.maxAttempts).toBe(5);
    expect(challenge.expiresOnUtc).toBeInstanceOf(Date);
  });

  it('should verify correct OTP code', () => {
    const challenge = OtpChallenge.issue(userId, OtpPurpose.Activation, codeHash, 5);
    const res = challenge.verify(codeHash, new Date());

    expect(res.isSuccess).toBe(true);
    expect(challenge.status).toBe(OtpStatus.Verified);
    expect(challenge.verifiedOnUtc).toBeInstanceOf(Date);
  });

  it('should handle incorrect OTP and increment attemptCount', () => {
    const challenge = OtpChallenge.issue(userId, OtpPurpose.Activation, codeHash, 5);
    const res = challenge.verify('wrong_hash', new Date());

    expect(res.isFailure).toBe(true);
    expect(res.error!.code).toBe('E-OTP-INVALID');
    expect(challenge.attemptCount).toBe(1);
    expect(challenge.status).toBe(OtpStatus.Issued);
  });

  it('should lock when maximum attempts are exceeded', () => {
    const challenge = OtpChallenge.issue(userId, OtpPurpose.Mfa, codeHash, 5, 3);
    
    // First failed attempt
    challenge.verify('wrong', new Date());
    // Second failed attempt
    challenge.verify('wrong2', new Date());
    // Third failed attempt (locks it)
    const res = challenge.verify('wrong3', new Date());

    expect(res.isFailure).toBe(true);
    expect(res.error!.code).toBe('E-OTP-LOCKED');
    expect(challenge.attemptCount).toBe(3);
    expect(challenge.status).toBe(OtpStatus.Locked);
  });

  it('should fail verification if expired', () => {
    const challenge = OtpChallenge.issue(userId, OtpPurpose.Activation, codeHash, 5);
    const futureDate = new Date(Date.now() + 10 * 60 * 1000); // 10 mins in the future
    const res = challenge.verify(codeHash, futureDate);

    expect(res.isFailure).toBe(true);
    expect(res.error!.code).toBe('E-OTP-EXPIRED');
    expect(challenge.status).toBe(OtpStatus.Expired);
  });
});
