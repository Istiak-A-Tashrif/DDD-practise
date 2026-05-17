import { Inject, Injectable } from '@nestjs/common';
import { UserAccount } from '../../../domain/user-account';
import { 
  UserAccountId, 
  EmailAddress, 
  MobileNumber 
} from '../../../domain/value-objects';
import { UserAccountRepository, UnitOfWork } from '../../../application/repositories';
import { UserAccountMapper } from '../mappers/user-account.mapper';
import { PrismaService } from '@building-blocks/infrastructure/prisma/prisma.service';

@Injectable()
export class PrismaUserAccountRepository implements UserAccountRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async getById(id: UserAccountId): Promise<UserAccount | null> {
    const raw = await this.prisma.userAccount.findUnique({
      where: { id: id.value },
      include: {
        sessions: true,
        trustedDevices: true,
        backupCodes: true,
        passwordResetTokens: true,
      }
    });

    if (!raw) return null;
    return UserAccountMapper.toDomain(raw);
  }

  async getByEmail(email: EmailAddress): Promise<UserAccount | null> {
    const raw = await this.prisma.userAccount.findUnique({
      where: { email: email.value },
      include: {
        sessions: true,
        trustedDevices: true,
        backupCodes: true,
        passwordResetTokens: true,
      }
    });

    if (!raw) return null;
    return UserAccountMapper.toDomain(raw);
  }

  async getByMobile(mobile: MobileNumber): Promise<UserAccount | null> {
    const raw = await this.prisma.userAccount.findUnique({
      where: { mobile: mobile.value },
      include: {
        sessions: true,
        trustedDevices: true,
        backupCodes: true,
        passwordResetTokens: true,
      }
    });

    if (!raw) return null;
    return UserAccountMapper.toDomain(raw);
  }

  async getByEmailOrMobile(email: EmailAddress, mobile: MobileNumber): Promise<UserAccount | null> {
    const raw = await this.prisma.userAccount.findFirst({
      where: {
        OR: [
          { email: email.value },
          { mobile: mobile.value }
        ]
      },
      include: {
        sessions: true,
        trustedDevices: true,
        backupCodes: true,
        passwordResetTokens: true,
      }
    });

    if (!raw) return null;
    return UserAccountMapper.toDomain(raw);
  }

  async getBySessionRefreshTokenHash(hash: string): Promise<UserAccount | null> {
    const session = await this.prisma.session.findFirst({
      where: { refreshTokenHash: hash }
    });

    if (!session) return null;

    return this.getById(UserAccountId.create(session.userAccountId).value);
  }

  async getByPasswordResetTokenHash(hash: string): Promise<UserAccount | null> {
    const token = await this.prisma.passwordResetToken.findFirst({
      where: { tokenHash: hash }
    });

    if (!token) return null;

    return this.getById(UserAccountId.create(token.userAccountId).value);
  }

  async search(query: string, limit: number, offset: number): Promise<{ items: UserAccount[]; total: number }> {
    const filter = query 
      ? {
          OR: [
            { email: { contains: query, mode: 'insensitive' as const } },
            { mobile: { contains: query } }
          ]
        }
      : {};

    const [raws, total] = await Promise.all([
      this.prisma.userAccount.findMany({
        where: filter,
        skip: offset,
        take: limit,
        orderBy: { createdOnUtc: 'desc' },
        include: {
          sessions: true,
          trustedDevices: true,
          backupCodes: true,
          passwordResetTokens: true,
        }
      }),
      this.prisma.userAccount.count({ where: filter })
    ]);

    return {
      items: raws.map(raw => UserAccountMapper.toDomain(raw)),
      total
    };
  }

  async add(account: UserAccount): Promise<void> {
    const data = UserAccountMapper.toPersistence(account);
    await this.prisma.userAccount.create({
      data: {
        ...data,
        sessions: {
          create: account.sessions.map(s => ({
            id: s.id.value,
            channel: s.channel,
            deviceFingerprint: s.deviceFingerprint.value,
            refreshTokenHash: s.refreshTokenHash,
            issuedOnUtc: s.issuedOnUtc,
            lastSeenUtc: s.lastSeenUtc,
            expiresOnUtc: s.expiresOnUtc,
            revokedOnUtc: s.revokedOnUtc,
          }))
        },
        trustedDevices: {
          create: account.trustedDevices.map(d => ({
            id: d.id.value,
            deviceFingerprint: d.deviceFingerprint.value,
            label: d.label,
            trustedUntilUtc: d.trustedUntilUtc,
          }))
        },
        backupCodes: {
          create: account.backupCodes.map(b => ({
            id: b.id.value,
            codeHash: b.codeHash,
            usedOnUtc: b.usedOnUtc,
          }))
        },
        passwordResetTokens: {
          create: account.passwordResetTokens.map(t => ({
            id: t.id.value,
            tokenHash: t.tokenHash,
            issuedOnUtc: t.issuedOnUtc,
            expiresOnUtc: t.expiresOnUtc,
            usedOnUtc: t.usedOnUtc,
          }))
        }
      }
    });
    (this.unitOfWork as any).track(account);
  }

  async update(account: UserAccount): Promise<void> {
    const data = UserAccountMapper.toPersistence(account);

    await this.prisma.$transaction(async (tx) => {
      // Clear out aggregate-owned children first to overwrite cleanly
      await tx.session.deleteMany({ where: { userAccountId: account.id.value } });
      await tx.trustedDevice.deleteMany({ where: { userAccountId: account.id.value } });
      await tx.backupCode.deleteMany({ where: { userAccountId: account.id.value } });
      await tx.passwordResetToken.deleteMany({ where: { userAccountId: account.id.value } });

      await tx.userAccount.update({
        where: { id: account.id.value, version: (account as any)._version || 0 },
        data: {
          ...data,
          version: { increment: 1 },
          sessions: {
            create: account.sessions.map(s => ({
              id: s.id.value,
              channel: s.channel,
              deviceFingerprint: s.deviceFingerprint.value,
              refreshTokenHash: s.refreshTokenHash,
              issuedOnUtc: s.issuedOnUtc,
              lastSeenUtc: s.lastSeenUtc,
              expiresOnUtc: s.expiresOnUtc,
              revokedOnUtc: s.revokedOnUtc,
            }))
          },
          trustedDevices: {
            create: account.trustedDevices.map(d => ({
              id: d.id.value,
              deviceFingerprint: d.deviceFingerprint.value,
              label: d.label,
              trustedUntilUtc: d.trustedUntilUtc,
            }))
          },
          backupCodes: {
            create: account.backupCodes.map(b => ({
              id: b.id.value,
              codeHash: b.codeHash,
              usedOnUtc: b.usedOnUtc,
            }))
          },
          passwordResetTokens: {
            create: account.passwordResetTokens.map(t => ({
              id: t.id.value,
              tokenHash: t.tokenHash,
              issuedOnUtc: t.issuedOnUtc,
              expiresOnUtc: t.expiresOnUtc,
              usedOnUtc: t.usedOnUtc,
            }))
          }
        }
      });
    });

    (this.unitOfWork as any).track(account);
  }

  async emailExists(email: EmailAddress): Promise<boolean> {
    const count = await this.prisma.userAccount.count({
      where: { email: email.value }
    });
    return count > 0;
  }

  async mobileExists(mobile: MobileNumber): Promise<boolean> {
    const count = await this.prisma.userAccount.count({
      where: { mobile: mobile.value }
    });
    return count > 0;
  }
}
