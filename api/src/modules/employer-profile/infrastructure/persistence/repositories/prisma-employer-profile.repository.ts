import { Inject, Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { EmployerProfile } from '../../../domain/employer-profile';
import { EmployerProfileId } from '../../../domain/value-objects';
import { EmployerProfileRepository, UnitOfWork } from '../../../application/repositories';
import { EmployerProfileMapper } from '../mappers/employer-profile.mapper';

import { PrismaService } from '@building-blocks/infrastructure/prisma/prisma.service';

@Injectable()
export class PrismaEmployerProfileRepository implements EmployerProfileRepository {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject('UnitOfWork') private readonly unitOfWork: UnitOfWork
  ) {}

  async getById(id: EmployerProfileId): Promise<EmployerProfile | null> {
    const raw = await this.prisma.employerProfile.findUnique({
      where: { id: id.value },
      include: { images: true, documents: true }
    });

    if (!raw) return null;
    return EmployerProfileMapper.toDomain(raw as any);
  }

  async getByUserId(userId: string): Promise<EmployerProfile | null> {
    const raw = await this.prisma.employerProfile.findUnique({
      where: { userId },
      include: { images: true, documents: true }
    });

    if (!raw) return null;
    return EmployerProfileMapper.toDomain(raw as any);
  }

  async companyIdentifierExists(identifier: string): Promise<boolean> {
    const count = await this.prisma.employerProfile.count({
      where: { companyIdentifier: identifier }
    });
    return count > 0;
  }

  async add(profile: EmployerProfile): Promise<void> {
    const data = EmployerProfileMapper.toPersistence(profile);
    await this.prisma.employerProfile.create({ data });
    (this.unitOfWork as any).track(profile);
  }

  async update(profile: EmployerProfile): Promise<void> {
    const data = EmployerProfileMapper.toPersistence(profile);
    await this.prisma.employerProfile.update({
      where: { id: profile.id.value },
      data: {
        ...data,
        version: { increment: 1 }
      }
    });
    (this.unitOfWork as any).track(profile);
  }
}
