import { 
  UserAccount, 
  OtpChallenge, 
  AdminActionLog,
  UserAccountId, 
  OtpChallengeId, 
  EmailAddress, 
  MobileNumber, 
  OtpPurpose 
} from '../../domain';

export interface UserAccountRepository {
  getById(id: UserAccountId): Promise<UserAccount | null>;
  getByEmail(email: EmailAddress): Promise<UserAccount | null>;
  getByMobile(mobile: MobileNumber): Promise<UserAccount | null>;
  getByEmailOrMobile(email: EmailAddress, mobile: MobileNumber): Promise<UserAccount | null>;
  getBySessionRefreshTokenHash(hash: string): Promise<UserAccount | null>;
  getByPasswordResetTokenHash(hash: string): Promise<UserAccount | null>;
  search(query: string, limit: number, offset: number): Promise<{ items: UserAccount[]; total: number }>;
  add(account: UserAccount): Promise<void>;
  update(account: UserAccount): Promise<void>;
  emailExists(email: EmailAddress): Promise<boolean>;
  mobileExists(mobile: MobileNumber): Promise<boolean>;
}

export interface OtpChallengeRepository {
  getById(id: OtpChallengeId): Promise<OtpChallenge | null>;
  getActiveByAccountAndPurpose(accountId: UserAccountId, purpose: OtpPurpose): Promise<OtpChallenge | null>;
  add(challenge: OtpChallenge): Promise<void>;
  update(challenge: OtpChallenge): Promise<void>;
}

export interface RevokedTokenStore {
  add(tokenIdOrRefreshHash: string, expiresOnUtc: Date): Promise<void>;
  isRevoked(tokenIdOrRefreshHash: string): Promise<boolean>;
}

export interface AdminActionLogRepository {
  add(log: AdminActionLog): Promise<void>;
  query(targetUserId: string): Promise<AdminActionLog[]>;
}

export interface UnitOfWork {
  saveChanges(): Promise<void>;
}
