import { OtpChallenge } from '../../../domain/otp-challenge';
import { OtpChallengeId, UserAccountId } from '../../../domain/value-objects';
import { OtpPurpose, OtpStatus } from '../../../domain/enums';
import { OtpChallenge as PrismaOtp } from '@prisma/client';

export class OtpChallengeMapper {
  public static toDomain(raw: PrismaOtp): OtpChallenge {
    const challenge = OtpChallenge.hydrate(
      OtpChallengeId.create(raw.id).value,
      UserAccountId.create(raw.userAccountId).value,
      raw.purpose as OtpPurpose,
      raw.codeHash,
      raw.status as OtpStatus,
      raw.attemptCount,
      raw.maxAttempts,
      raw.issuedOnUtc,
      raw.expiresOnUtc,
      raw.verifiedOnUtc
    );

    // Track original version for optimistic concurrency
    (challenge as any)._version = raw.version;

    return challenge;
  }

  public static toPersistence(domain: OtpChallenge): any {
    return {
      id: domain.id.value,
      userAccountId: domain.userAccountId.value,
      purpose: domain.purpose,
      codeHash: domain.codeHash,
      status: domain.status,
      attemptCount: domain.attemptCount,
      maxAttempts: domain.maxAttempts,
      issuedOnUtc: domain.issuedOnUtc,
      expiresOnUtc: domain.expiresOnUtc,
      verifiedOnUtc: domain.verifiedOnUtc,
      version: (domain as any)._version || 0,
    };
  }
}
