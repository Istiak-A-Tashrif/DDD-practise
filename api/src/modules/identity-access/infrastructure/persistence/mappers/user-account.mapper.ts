import { UserAccount } from '../../../domain/user-account';
import { 
  UserAccountId, 
  Credential, 
  EmailAddress, 
  MobileNumber, 
  PasswordHash, 
  LockState, 
  MfaConfiguration,
  SessionId,
  DeviceFingerprint,
  TrustedDeviceId,
  BackupCodeId,
  PasswordResetTokenId
} from '../../../domain/value-objects';
import { UserRole, AccountStatus } from '../../../domain/enums';
import { Session, TrustedDevice, BackupCode, PasswordResetToken } from '../../../domain/entities';
import { 
  UserAccount as PrismaUser, 
  Session as PrismaSession, 
  TrustedDevice as PrismaDevice, 
  BackupCode as PrismaBackupCode, 
  PasswordResetToken as PrismaResetToken 
} from '@prisma/client';

export class UserAccountMapper {
  public static toDomain(
    raw: PrismaUser & {
      sessions: PrismaSession[];
      trustedDevices: PrismaDevice[];
      backupCodes: PrismaBackupCode[];
      passwordResetTokens: PrismaResetToken[];
    }
  ): UserAccount {
    const lockVal = raw.lockState as any;
    const mfaVal = raw.mfa as any;

    const email = EmailAddress.create(raw.email).value;
    const mobile = MobileNumber.create(raw.mobile).value;
    const passwordHash = PasswordHash.create(raw.passwordAlgorithm, raw.passwordHash).value;
    const credential = Credential.create(email, mobile, passwordHash).value;

    const lockState = LockState.create(
      lockVal.isLocked,
      lockVal.lockedUntilUtc ? new Date(lockVal.lockedUntilUtc) : null,
      lockVal.failedLoginCount,
      lockVal.failedOtpCount
    ).value;

    const mfa = MfaConfiguration.create(
      mfaVal.enabled,
      mfaVal.method,
      mfaVal.secretRef
    ).value;

    const account = UserAccount.hydrate(
      UserAccountId.create(raw.id).value,
      credential,
      raw.role as UserRole,
      raw.status as AccountStatus,
      lockState,
      mfa,
      raw.backupCodes.map(b => BackupCode.hydrate(
        BackupCodeId.create(b.id).value,
        b.codeHash,
        b.usedOnUtc
      )),
      raw.trustedDevices.map(d => TrustedDevice.create(
        TrustedDeviceId.create(d.id).value,
        DeviceFingerprint.create(d.deviceFingerprint).value,
        d.label,
        d.trustedUntilUtc
      )),
      raw.sessions.map(s => Session.hydrate(
        SessionId.create(s.id).value,
        s.channel,
        DeviceFingerprint.create(s.deviceFingerprint).value,
        s.refreshTokenHash,
        s.issuedOnUtc,
        s.lastSeenUtc,
        s.expiresOnUtc,
        s.revokedOnUtc
      )),
      raw.passwordHistory as string[],
      raw.permissions as string[],
      raw.identityVerified,
      raw.activatedOnUtc,
      raw.suspendedReason,
      raw.deactivatedOnUtc,
      raw.createdOnUtc,
      raw.updatedOnUtc,
      raw.passwordResetTokens.map(t => PasswordResetToken.hydrate(
        PasswordResetTokenId.create(t.id).value,
        t.tokenHash,
        t.issuedOnUtc,
        t.expiresOnUtc,
        t.usedOnUtc
      ))
    );

    // Track original version for optimistic concurrency
    (account as any)._version = raw.version;

    return account;
  }

  public static toPersistence(domain: UserAccount): any {
    return {
      id: domain.id.value,
      email: domain.credential.email.value,
      mobile: domain.credential.mobile.value,
      passwordAlgorithm: domain.credential.passwordHash.algorithm,
      passwordHash: domain.credential.passwordHash.value,
      passwordHistory: domain.passwordHistory,
      role: domain.role,
      status: domain.status,
      permissions: domain.permissions,
      lockState: {
        isLocked: domain.lockState.isLocked,
        lockedUntilUtc: domain.lockState.lockedUntilUtc?.toISOString() || null,
        failedLoginCount: domain.lockState.failedLoginCount,
        failedOtpCount: domain.lockState.failedOtpCount,
      },
      mfa: {
        enabled: domain.mfa.enabled,
        method: domain.mfa.method,
        secretRef: domain.mfa.secretRef,
      },
      identityVerified: domain.identityVerified,
      suspendedReason: domain.suspendedReason,
      activatedOnUtc: domain.activatedOnUtc,
      deactivatedOnUtc: domain.deactivatedOnUtc,
      createdOnUtc: domain.createdOnUtc,
      updatedOnUtc: domain.updatedOnUtc,
      version: (domain as any)._version || 0,
    };
  }
}
