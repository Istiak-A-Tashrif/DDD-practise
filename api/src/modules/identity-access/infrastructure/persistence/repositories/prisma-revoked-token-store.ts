import { Inject, Injectable } from '@nestjs/common';
import { RevokedTokenStore } from '../../../application/repositories';
import { PrismaService } from '@building-blocks/infrastructure/prisma/prisma.service';

@Injectable()
export class PrismaRevokedTokenStore implements RevokedTokenStore {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async add(tokenIdOrRefreshHash: string, expiresOnUtc: Date): Promise<void> {
    await this.prisma.revokedToken.upsert({
      where: { tokenIdOrRefreshHash },
      update: { expiresOnUtc },
      create: {
        tokenIdOrRefreshHash,
        revokedOnUtc: new Date(),
        expiresOnUtc
      }
    });
  }

  async isRevoked(tokenIdOrRefreshHash: string): Promise<boolean> {
    const record = await this.prisma.revokedToken.findUnique({
      where: { tokenIdOrRefreshHash }
    });
    return record !== null;
  }
}
