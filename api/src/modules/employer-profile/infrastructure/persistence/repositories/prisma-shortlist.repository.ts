import { PrismaClient } from '@prisma/client';
import { Shortlist } from '../../../domain/shortlist';
import { ShortlistId, EmployerProfileId } from '../../../domain/value-objects';
import { ShortlistRepository, UnitOfWork } from '../../../application/repositories';
import { Inject, Injectable } from '@nestjs/common';

import { PrismaService } from '@building-blocks/infrastructure/prisma/prisma.service';

@Injectable()
export class PrismaShortlistRepository implements ShortlistRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async getById(id: ShortlistId): Promise<Shortlist | null> {
    const raw = await this.prisma.shortlist.findUnique({
      where: { id: id.value },
      include: { members: true }
    });

    if (!raw) return null;
    // Map to domain... (simplified here)
    return (Shortlist as any).reconstitute(raw);
  }

  async getByEmployerProfileId(profileId: EmployerProfileId): Promise<Shortlist[]> {
    const raws = await this.prisma.shortlist.findMany({
      where: { employerProfileId: profileId.value },
      include: { members: true }
    });
    return raws.map(raw => (Shortlist as any).reconstitute(raw));
  }

  async add(shortlist: Shortlist): Promise<void> {
    const data = {
      id: shortlist.id.value,
      employerProfileId: shortlist.employerProfileId.value,
      name: shortlist.name,
      isDeleted: shortlist.isDeleted,
      createdOnUtc: shortlist.createdOnUtc,
      updatedOnUtc: shortlist.updatedOnUtc,
      version: 0
    };
    await this.prisma.shortlist.create({ data });
    (this.unitOfWork as any).track(shortlist);
  }

  async update(shortlist: Shortlist): Promise<void> {
    await this.prisma.shortlist.update({
      where: { id: shortlist.id.value },
      data: {
        name: shortlist.name,
        isDeleted: shortlist.isDeleted,
        updatedOnUtc: shortlist.updatedOnUtc,
        version: { increment: 1 }
      }
    });
    (this.unitOfWork as any).track(shortlist);
  }
}
