import { Injectable, Inject } from '@nestjs/common';
import { PrismaService } from '@building-blocks/infrastructure/prisma/prisma.service';
import { UnitOfWork } from '../../application/repositories';
import { AggregateRoot } from '@building-blocks/domain';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PrismaUnitOfWork implements UnitOfWork {
  private _trackedAggregates: AggregateRoot<any>[] = [];

  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  public track(aggregate: AggregateRoot<any>): void {
    if (!this._trackedAggregates.includes(aggregate)) {
      this._trackedAggregates.push(aggregate);
    }
  }

  async saveChanges(): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      for (const aggregate of this._trackedAggregates) {
        const events = aggregate.domainEvents;
        
        for (const event of events) {
          await tx.identityAccessOutboxMessage.create({
            data: {
              id: uuidv4(),
              type: event.constructor.name,
              content: JSON.parse(JSON.stringify(event)),
              occurredOnUtc: new Date(),
            }
          });
        }
        
        aggregate.clearDomainEvents();
      }

      this._trackedAggregates = [];
    });
  }
}
