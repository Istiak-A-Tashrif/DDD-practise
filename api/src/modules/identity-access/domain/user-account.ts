import { AggregateRoot, Result, Error } from '@building-blocks/domain';
import { 
  UserAccountId, 
  Credential, 
  LockState, 
  MfaConfiguration, 
  SessionId, 
  DeviceFingerprint, 
  TrustedDeviceId, 
  BackupCodeId, 
  PasswordResetTokenId,
  PasswordHash
} from './value-objects';
import { UserRole, AccountStatus } from './enums';
import { Session, TrustedDevice, BackupCode, PasswordResetToken } from './entities';
import { AccountStateMachine } from './services/account-state-machine';
import { PermissionResolver } from './services/permission-resolver';
import { 
  UserRegisteredDomainEvent, 
  UserAccountActivatedDomainEvent, 
  UserAccountSuspendedDomainEvent, 
  UserAccountReinstatedDomainEvent, 
  AccountDeactivatedDomainEvent, 
  UserLoggedInDomainEvent, 
  UserLoginFailedDomainEvent, 
  PasswordResetDomainEvent, 
  RoleAssignedDomainEvent,
  MfaEnabledEvent,
  MfaDisabledEvent,
  BackupCodeRedeemedEvent,
  SessionRevokedEvent,
  AccountUnlockedEvent,
  IdentityVerificationAppliedEvent
} from './events';

export class UserAccount extends AggregateRoot<UserAccountId> {
  private constructor(
    id: UserAccountId,
    public credential: Credential,
    public role: UserRole,
    public status: AccountStatus,
    public lockState: LockState,
    public mfa: MfaConfiguration,
    public backupCodes: BackupCode[],
    public trustedDevices: TrustedDevice[],
    public sessions: Session[],
    public readonly passwordHistory: string[],
    public permissions: string[],
    public identityVerified: boolean,
    public activatedOnUtc: Date | null,
    public suspendedReason: string | null,
    public deactivatedOnUtc: Date | null,
    public readonly createdOnUtc: Date,
    public updatedOnUtc: Date,
    public passwordResetTokens: PasswordResetToken[] = []
  ) {
    super(id);
  }

  public static provision(
    id: UserAccountId,
    credential: Credential,
    role: UserRole
  ): UserAccount {
    const status = AccountStatus.PendingActivation;
    const lockState = LockState.initial();
    const mfa = MfaConfiguration.disabled();
    const permissions = PermissionResolver.resolve(role);
    const now = new Date();

    const account = new UserAccount(
      id,
      credential,
      role,
      status,
      lockState,
      mfa,
      [],
      [],
      [],
      [],
      permissions,
      false,
      null,
      null,
      null,
      now,
      now
    );

    account.raise(
      new UserRegisteredDomainEvent(
        id.value,
        role,
        credential.email.value
      )
    );

    return account;
  }

  // Used for mapping/loading from Prisma persistence context
  public static hydrate(
    id: UserAccountId,
    credential: Credential,
    role: UserRole,
    status: AccountStatus,
    lockState: LockState,
    mfa: MfaConfiguration,
    backupCodes: BackupCode[],
    trustedDevices: TrustedDevice[],
    sessions: Session[],
    passwordHistory: string[],
    permissions: string[],
    identityVerified: boolean,
    activatedOnUtc: Date | null,
    suspendedReason: string | null,
    deactivatedOnUtc: Date | null,
    createdOnUtc: Date,
    updatedOnUtc: Date,
    passwordResetTokens: PasswordResetToken[] = []
  ): UserAccount {
    return new UserAccount(
      id,
      credential,
      role,
      status,
      lockState,
      mfa,
      backupCodes,
      trustedDevices,
      sessions,
      passwordHistory,
      permissions,
      identityVerified,
      activatedOnUtc,
      suspendedReason,
      deactivatedOnUtc,
      createdOnUtc,
      updatedOnUtc,
      passwordResetTokens
    );
  }

  public activate(nowUtc: Date = new Date()): Result {
    const transitionRes = AccountStateMachine.ensureTransitionAllowed(
      this.status,
      AccountStatus.Active
    );
    if (transitionRes.isFailure) return transitionRes;

    this.status = AccountStatus.Active;
    this.activatedOnUtc = nowUtc;
    this.updatedOnUtc = nowUtc;

    this.raise(new UserAccountActivatedDomainEvent(this.id.value, nowUtc));
    return Result.success();
  }

  public recordSuccessfulLogin(
    channel: string,
    deviceFingerprint: DeviceFingerprint,
    refreshTokenHash: string,
    expiresOnUtc: Date,
    nowUtc: Date = new Date()
  ): Result {
    if (this.status !== AccountStatus.Active) {
      return Result.failure(
        Error.create('INVALID_STATUS', 'Login only permitted for Active accounts')
      );
    }

    if (this.lockState.isLocked && this.lockState.lockedUntilUtc && nowUtc < this.lockState.lockedUntilUtc) {
      return Result.failure(Error.create('E-LOGIN-ACCOUNT-LOCKED', 'Account is locked'));
    }

    this.lockState = this.lockState.reset();
    
    const sessionId = SessionId.generate();
    const session = Session.create(
      sessionId,
      channel,
      deviceFingerprint,
      refreshTokenHash,
      nowUtc,
      expiresOnUtc
    );
    this.sessions.push(session);
    this.updatedOnUtc = nowUtc;

    this.raise(new UserLoggedInDomainEvent(this.id.value, sessionId.value, channel));
    return Result.success();
  }

  public recordFailedLogin(identifier: string, reason: string, nowUtc: Date = new Date()): void {
    this.lockState = this.lockState.incrementFailedLogin();
    this.updatedOnUtc = nowUtc;

    this.raise(new UserLoginFailedDomainEvent(identifier, reason));
  }

  public enableMfa(
    method: string,
    secretRef: string,
    backupCodeHashes: string[],
    nowUtc: Date = new Date()
  ): Result {
    if (this.status !== AccountStatus.Active) {
      return Result.failure(
        Error.create('INVALID_STATUS', 'MFA can only be enabled on Active accounts')
      );
    }

    const mfaRes = MfaConfiguration.create(true, method, secretRef);
    if (mfaRes.isFailure) return Result.failure(mfaRes.error!);

    this.mfa = mfaRes.value;
    this.backupCodes = backupCodeHashes.map(hash => 
      BackupCode.create(BackupCodeId.generate(), hash)
    );
    this.updatedOnUtc = nowUtc;

    this.raise(new MfaEnabledEvent(this.id, method));
    return Result.success();
  }

  public disableMfa(nowUtc: Date = new Date()): void {
    this.mfa = MfaConfiguration.disabled();
    this.backupCodes = [];
    this.updatedOnUtc = nowUtc;

    this.raise(new MfaDisabledEvent(this.id));
  }

  public redeemBackupCode(codeHash: string, nowUtc: Date = new Date()): Result {
    const backupCode = this.backupCodes.find(c => c.codeHash === codeHash && !c.isUsed);
    if (!backupCode) {
      return Result.failure(Error.create('INVALID_BACKUP_CODE', 'Invalid or already used backup code'));
    }

    backupCode.redeem(nowUtc);
    this.updatedOnUtc = nowUtc;

    this.raise(new BackupCodeRedeemedEvent(this.id, codeHash));
    return Result.success();
  }

  public trustDevice(
    deviceFingerprint: DeviceFingerprint,
    label: string,
    untilUtc: Date,
    nowUtc: Date = new Date()
  ): void {
    this.trustedDevices = this.trustedDevices.filter(
      d => d.deviceFingerprint.value !== deviceFingerprint.value
    );

    const device = TrustedDevice.create(
      TrustedDeviceId.generate(),
      deviceFingerprint,
      label,
      untilUtc
    );
    this.trustedDevices.push(device);
    this.updatedOnUtc = nowUtc;
  }

  public revokeSession(sessionId: string, nowUtc: Date = new Date()): void {
    const session = this.sessions.find(s => s.id.value === sessionId);
    if (session && !session.isRevoked) {
      session.revoke(nowUtc);
      this.updatedOnUtc = nowUtc;

      this.raise(new SessionRevokedEvent(this.id, sessionId));
    }
  }

  public revokeAllSessions(nowUtc: Date = new Date()): void {
    let changed = false;
    for (const session of this.sessions) {
      if (!session.isRevoked) {
        session.revoke(nowUtc);
        this.raise(new SessionRevokedEvent(this.id, session.id.value));
        changed = true;
      }
    }
    if (changed) {
      this.updatedOnUtc = nowUtc;
    }
  }

  public touchSession(
    sessionId: string,
    inactivityTimeoutMinutes: number,
    nowUtc: Date = new Date()
  ): void {
    const session = this.sessions.find(s => s.id.value === sessionId);
    if (session) {
      if (session.isExpired(nowUtc, inactivityTimeoutMinutes)) {
        session.revoke(nowUtc);
        this.raise(new SessionRevokedEvent(this.id, sessionId));
      } else {
        session.touch(nowUtc);
      }
      this.updatedOnUtc = nowUtc;
    }
  }

  public issuePasswordResetToken(tokenHash: string, expiresOnUtc: Date, nowUtc: Date = new Date()): void {
    // Invalidate prior active password reset tokens
    for (const token of this.passwordResetTokens) {
      if (!token.isUsed) {
        token.use(nowUtc);
      }
    }

    const token = PasswordResetToken.create(
      PasswordResetTokenId.generate(),
      tokenHash,
      nowUtc,
      expiresOnUtc
    );
    this.passwordResetTokens.push(token);
    this.updatedOnUtc = nowUtc;
  }

  public completePasswordReset(
    tokenHash: string,
    newPasswordHash: string,
    nowUtc: Date = new Date()
  ): Result {
    const token = this.passwordResetTokens.find(
      t => t.tokenHash === tokenHash && t.isValid(nowUtc)
    );
    if (!token) {
      return Result.failure(
        Error.create('E-RESET-TOKEN-INVALID', 'Invalid or expired password reset token')
      );
    }

    // Check password re-use policy
    const reuseHashes = [this.credential.passwordHash.value, ...this.passwordHistory];
    if (reuseHashes.includes(newPasswordHash)) {
      return Result.failure(
        Error.create('E-RESET-INVALID-PASSWORD', 'Password cannot equal any of the last 3 passwords')
      );
    }

    // Update history
    this.passwordHistory.unshift(this.credential.passwordHash.value);
    if (this.passwordHistory.length > 3) {
      this.passwordHistory.pop();
    }

    const hashRes = PasswordHash.create('argon2id', newPasswordHash);
    if (hashRes.isFailure) return Result.failure(hashRes.error!);

    this.credential = Credential.create(
      this.credential.email,
      this.credential.mobile,
      hashRes.value
    ).value;

    token.use(nowUtc);
    this.revokeAllSessions(nowUtc);
    this.lockState = this.lockState.reset();
    this.updatedOnUtc = nowUtc;

    this.raise(new PasswordResetDomainEvent(this.id.value));
    return Result.success();
  }

  public changePassword(newPasswordHash: string, nowUtc: Date = new Date()): Result {
    if (this.status !== AccountStatus.Active) {
      return Result.failure(
        Error.create('INVALID_STATUS', 'Password change only legal for Active accounts')
      );
    }

    const reuseHashes = [this.credential.passwordHash.value, ...this.passwordHistory];
    if (reuseHashes.includes(newPasswordHash)) {
      return Result.failure(
        Error.create('E-RESET-INVALID-PASSWORD', 'Password cannot equal any of the last 3 passwords')
      );
    }

    this.passwordHistory.unshift(this.credential.passwordHash.value);
    if (this.passwordHistory.length > 3) {
      this.passwordHistory.pop();
    }

    const hashRes = PasswordHash.create('argon2id', newPasswordHash);
    if (hashRes.isFailure) return Result.failure(hashRes.error!);

    this.credential = Credential.create(
      this.credential.email,
      this.credential.mobile,
      hashRes.value
    ).value;

    this.revokeAllSessions(nowUtc);
    this.updatedOnUtc = nowUtc;

    this.raise(new PasswordResetDomainEvent(this.id.value));
    return Result.success();
  }

  public assignRole(
    role: UserRole,
    grantedByAdminId: string,
    nowUtc: Date = new Date()
  ): void {
    this.role = role;
    this.permissions = PermissionResolver.resolve(role);
    this.updatedOnUtc = nowUtc;

    this.raise(new RoleAssignedDomainEvent(this.id.value, role, grantedByAdminId));
  }

  public suspend(
    reason: string,
    byAdminId: string,
    nowUtc: Date = new Date()
  ): Result {
    if (!reason || reason.trim().length === 0) {
      return Result.failure(Error.create('SUSPEND_REASON_REQUIRED', 'Suspension reason is required'));
    }

    const transitionRes = AccountStateMachine.ensureTransitionAllowed(
      this.status,
      AccountStatus.Suspended
    );
    if (transitionRes.isFailure) return transitionRes;

    this.status = AccountStatus.Suspended;
    this.suspendedReason = reason;
    this.revokeAllSessions(nowUtc);
    this.updatedOnUtc = nowUtc;

    this.raise(new UserAccountSuspendedDomainEvent(this.id.value, reason, byAdminId));
    return Result.success();
  }

  public reinstate(byAdminId: string, nowUtc: Date = new Date()): Result {
    const transitionRes = AccountStateMachine.ensureTransitionAllowed(
      this.status,
      AccountStatus.Active
    );
    if (transitionRes.isFailure) return transitionRes;

    this.status = AccountStatus.Active;
    this.suspendedReason = null;
    this.updatedOnUtc = nowUtc;

    this.raise(new UserAccountReinstatedDomainEvent(this.id.value, byAdminId));
    return Result.success();
  }

  public deactivate(nowUtc: Date = new Date()): Result {
    const transitionRes = AccountStateMachine.ensureTransitionAllowed(
      this.status,
      AccountStatus.Deactivated
    );
    if (transitionRes.isFailure) return transitionRes;

    this.status = AccountStatus.Deactivated;
    this.deactivatedOnUtc = nowUtc;
    this.revokeAllSessions(nowUtc);
    this.updatedOnUtc = nowUtc;

    this.raise(new AccountDeactivatedDomainEvent(this.id.value, nowUtc));
    return Result.success();
  }

  public reactivateAfterDeactivation(
    nowUtc: Date = new Date(),
    isAdminReactivation: boolean = false
  ): Result {
    if (this.status !== AccountStatus.Deactivated) {
      return Result.failure(
        Error.create('INVALID_STATUS', 'Only deactivated accounts can reactivate')
      );
    }

    // Check 12-month retention window
    if (this.deactivatedOnUtc) {
      const twelveMonthsMs = 365 * 24 * 60 * 60 * 1000;
      if (nowUtc.getTime() - this.deactivatedOnUtc.getTime() > twelveMonthsMs) {
        return Result.failure(
          Error.create('RETENTION_EXPIRED', 'Account retention period (12 months) has expired')
        );
      }
    }

    const targetStatus = isAdminReactivation ? AccountStatus.Active : AccountStatus.PendingActivation;
    const transitionRes = AccountStateMachine.ensureTransitionAllowed(this.status, targetStatus);
    if (transitionRes.isFailure) return transitionRes;

    this.status = targetStatus;
    this.deactivatedOnUtc = null;
    this.updatedOnUtc = nowUtc;

    this.raise(new UserAccountReinstatedDomainEvent(this.id.value, isAdminReactivation ? 'admin' : null));
    return Result.success();
  }

  public lock(untilUtc: Date, nowUtc: Date = new Date()): void {
    this.lockState = LockState.create(true, untilUtc, this.lockState.failedLoginCount, this.lockState.failedOtpCount).value;
    this.updatedOnUtc = nowUtc;
  }

  public unlock(nowUtc: Date = new Date()): void {
    if (this.lockState.isLocked) {
      this.lockState = LockState.initial();
      this.updatedOnUtc = nowUtc;

      this.raise(new AccountUnlockedEvent(this.id));
    }
  }

  public applyGovernmentIdentityVerified(registry: string, nowUtc: Date = new Date()): void {
    this.identityVerified = true;
    this.updatedOnUtc = nowUtc;

    this.raise(new IdentityVerificationAppliedEvent(this.id, registry));
  }

  public recordOtpFailure(
    maxAttempts: number = 3,
    lockDurationMinutes: number = 15,
    nowUtc: Date = new Date()
  ): void {
    this.lockState = this.lockState.incrementFailedOtp(maxAttempts, lockDurationMinutes);
    this.updatedOnUtc = nowUtc;
  }
}
