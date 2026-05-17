import { Inject, Injectable } from '@nestjs/common';
import { OtpChallenge } from '../../../domain/otp-challenge';
import { OtpChallengeId, UserAccountId } from '../../../domain/value-objects';
import { OtpPurpose, OtpStatus } from '../../../domain/enums';
import { OtpChallengeRepository, UnitOfWork } from '../../../application/repositories';
import { OtpChallengeMapper } from '../mappers/otp-challenge.mapper';
import { PrismaService } from '@building-blocks/infrastructure/prisma/prisma.service';

@Injectable()
export class PrismaOtpChallengeRepository implements OtpChallengeRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async getById(id: OtpChallengeId): Promise<OtpChallenge | null> {
    const raw = await this.prisma.otpChallenge.findUnique({
      where: { id: id.value }
    });

    if (!raw) return null;
    return OtpChallengeMapper.toDomain(raw);
  }

  async getActiveByAccountAndPurpose(accountId: UserAccountId, purpose: OtpPurpose): Promise<OtpChallenge | null> {
    const raw = await this.prisma.otpChallenge.findFirst({
      where: {
        userAccountId: accountId.value,
        purpose: purpose,
        status: OtpStatus.Issued,
        expiresOnUtc: { gt: new Date() }
      },
      orderBy: { issuedOnUtc: 'desc' }
    });

    if (!raw) return null;
    return OtpChallengeMapper.toDomain(raw);
  }

  async add(challenge: OtpChallenge): Promise<void> {
    const data = OtpChallengeMapper.toPersistence(challenge);
    await this.prisma.otpChallenge.create({ data });
    (this.unitOfWork as any).track(challenge);
  }

  async update(challenge: OtpChallenge): Promise<void> {
    const data = OtpChallengeMapper.toPersistence(challenge);
    await this.prisma.otpChallenge.update({
      where: { id: challenge.id.value, version: (challenge as any)._version || 0 },
      data: {
        ...data,
        version: { increment: 1 }
      }
    });
    (this.unitOfWork as any).track(challenge);
  }
}
