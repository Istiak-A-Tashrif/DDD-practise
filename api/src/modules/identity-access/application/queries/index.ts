import { QueryHandler, IQueryHandler } from '@nestjs/cqrs';
import { Inject } from '@nestjs/common';
import { Result, Error } from '@building-blocks/domain';
import { UserAccountRepository, AdminActionLogRepository } from '../repositories';
import { UserAccountId, AdminActionLog, AdminActionType } from '../../domain';

export class GetMyAccountQuery {
  constructor(public readonly userId: string) {}
}

export interface AccountDto {
  userId: string;
  email: string;
  mobile: string;
  role: string;
  status: string;
  mfaEnabled: boolean;
  identityVerified: boolean;
}

@QueryHandler(GetMyAccountQuery)
export class GetMyAccountHandler implements IQueryHandler<GetMyAccountQuery, AccountDto | null> {
  constructor(@Inject('UserAccountRepository') private readonly repo: UserAccountRepository) {}

  async execute(query: GetMyAccountQuery): Promise<AccountDto | null> {
    const idRes = UserAccountId.create(query.userId);
    if (idRes.isFailure) return null;
    const account = await this.repo.getById(idRes.value);
    if (!account) return null;
    const mobile = account.credential.mobile.value;
    const masked = mobile.length > 6 ? `${mobile.slice(0, 4)}******${mobile.slice(-2)}` : '******';
    return {
      userId: account.id.value,
      email: account.credential.email.value,
      mobile: masked,
      role: account.role,
      status: account.status,
      mfaEnabled: account.mfa.enabled,
      identityVerified: account.identityVerified,
    };
  }
}

export class GetMySessionsQuery {
  constructor(public readonly userId: string) {}
}

export interface SessionDto {
  sessionId: string;
  channel: string;
  deviceFingerprint: string;
  issuedOnUtc: Date;
  lastSeenUtc: Date;
  expiresOnUtc: Date;
  revoked: boolean;
}

@QueryHandler(GetMySessionsQuery)
export class GetMySessionsHandler implements IQueryHandler<GetMySessionsQuery, SessionDto[]> {
  constructor(@Inject('UserAccountRepository') private readonly repo: UserAccountRepository) {}

  async execute(query: GetMySessionsQuery): Promise<SessionDto[]> {
    const idRes = UserAccountId.create(query.userId);
    if (idRes.isFailure) return [];
    const account = await this.repo.getById(idRes.value);
    if (!account) return [];
    return account.sessions.map((s) => ({
      sessionId: s.id.value,
      channel: s.channel,
      deviceFingerprint: s.deviceFingerprint.value,
      issuedOnUtc: s.issuedOnUtc,
      lastSeenUtc: s.lastSeenUtc,
      expiresOnUtc: s.expiresOnUtc,
      revoked: s.revokedOnUtc != null,
    }));
  }
}

export class GetMfaStatusQuery {
  constructor(public readonly userId: string) {}
}

export interface MfaStatusDto {
  enabled: boolean;
  method: string;
  backupCodesRemaining: number;
}

@QueryHandler(GetMfaStatusQuery)
export class GetMfaStatusHandler implements IQueryHandler<GetMfaStatusQuery, MfaStatusDto | null> {
  constructor(@Inject('UserAccountRepository') private readonly repo: UserAccountRepository) {}

  async execute(query: GetMfaStatusQuery): Promise<MfaStatusDto | null> {
    const idRes = UserAccountId.create(query.userId);
    if (idRes.isFailure) return null;
    const account = await this.repo.getById(idRes.value);
    if (!account) return null;
    const remaining = account.backupCodes.filter((c) => !c.usedOnUtc).length;
    return {
      enabled: account.mfa.enabled,
      method: account.mfa.method,
      backupCodesRemaining: remaining,
    };
  }
}

export class ListUsersQuery {
  constructor(
    public readonly search: string,
    public readonly limit: number = 20,
    public readonly offset: number = 0
  ) {}
}

export interface UserListItemDto {
  userId: string;
  email: string;
  role: string;
  status: string;
}

export interface PagedResult<T> {
  items: T[];
  total: number;
}

@QueryHandler(ListUsersQuery)
export class ListUsersHandler implements IQueryHandler<ListUsersQuery, PagedResult<UserListItemDto>> {
  constructor(@Inject('UserAccountRepository') private readonly repo: UserAccountRepository) {}

  async execute(query: ListUsersQuery): Promise<PagedResult<UserListItemDto>> {
    const { items, total } = await this.repo.search(query.search ?? '', query.limit, query.offset);
    return {
      items: items.map((a) => ({
        userId: a.id.value,
        email: a.credential.email.value,
        role: a.role,
        status: a.status,
      })),
      total,
    };
  }
}

export class GetUserAsAdminQuery {
  constructor(public readonly userId: string, public readonly adminUserId: string) {}
}

export interface AdminUserDetailDto {
  userId: string;
  email: string;
  mobile: string;
  role: string;
  status: string;
  identityVerified: boolean;
  sessionCount: number;
  lockState: string;
}

@QueryHandler(GetUserAsAdminQuery)
export class GetUserAsAdminHandler implements IQueryHandler<GetUserAsAdminQuery, AdminUserDetailDto | null> {
  constructor(
    @Inject('UserAccountRepository') private readonly repo: UserAccountRepository,
    @Inject('AdminActionLogRepository') private readonly adminLog: AdminActionLogRepository
  ) {}

  async execute(query: GetUserAsAdminQuery): Promise<AdminUserDetailDto | null> {
    const idRes = UserAccountId.create(query.userId);
    if (idRes.isFailure) return null;
    const account = await this.repo.getById(idRes.value);
    if (!account) return null;
    await this.adminLog.add(
      AdminActionLog.record(query.adminUserId, AdminActionType.Viewed, query.userId, null)
    );
    return {
      userId: account.id.value,
      email: account.credential.email.value,
      mobile: account.credential.mobile.value,
      role: account.role,
      status: account.status,
      identityVerified: account.identityVerified,
      sessionCount: account.sessions.filter((s) => !s.revokedOnUtc).length,
      lockState: account.lockState.isLocked ? 'Locked' : 'Unlocked',
    };
  }
}

export class GetAdminActionLogQuery {
  constructor(public readonly targetUserId: string) {}
}

export interface AdminActionDto {
  id: string;
  adminUserId: string;
  actionType: string;
  targetUserId: string;
  reason: string | null;
  occurredOnUtc: Date;
}

@QueryHandler(GetAdminActionLogQuery)
export class GetAdminActionLogHandler implements IQueryHandler<GetAdminActionLogQuery, AdminActionDto[]> {
  constructor(@Inject('AdminActionLogRepository') private readonly repo: AdminActionLogRepository) {}

  async execute(query: GetAdminActionLogQuery): Promise<AdminActionDto[]> {
    const logs = await this.repo.query(query.targetUserId);
    return logs.map((l) => ({
      id: l.id,
      adminUserId: l.adminUserId,
      actionType: l.actionType,
      targetUserId: l.targetUserId,
      reason: l.reason,
      occurredOnUtc: l.occurredOnUtc,
    }));
  }
}
