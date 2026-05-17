import { Inject, Injectable } from '@nestjs/common';
import { AdminActionLog } from '../../../domain/entities/admin-action-log';
import { AdminActionType } from '../../../domain/enums';
import { AdminActionLogRepository } from '../../../application/repositories';
import { PrismaService } from '@building-blocks/infrastructure/prisma/prisma.service';

@Injectable()
export class PrismaAdminActionLogRepository implements AdminActionLogRepository {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async add(log: AdminActionLog): Promise<void> {
    await this.prisma.adminActionLog.create({
      data: {
        id: log.id,
        adminUserId: log.adminUserId,
        actionType: log.actionType,
        targetUserId: log.targetUserId,
        reason: log.reason,
        occurredOnUtc: log.occurredOnUtc
      }
    });
  }

  async query(targetUserId: string): Promise<AdminActionLog[]> {
    const raws = await this.prisma.adminActionLog.findMany({
      where: { targetUserId },
      orderBy: { occurredOnUtc: 'desc' }
    });

    return raws.map(raw => AdminActionLog.hydrate(
      raw.id,
      raw.adminUserId,
      raw.actionType as AdminActionType,
      raw.targetUserId,
      raw.reason,
      raw.occurredOnUtc
    ));
  }
}
