import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaClient } from '@prisma/client';
import { IntegrationEventMapper } from '../mappers/integration-event.mapper';

@Injectable()
export class OutboxRelay {
  private readonly logger = new Logger(OutboxRelay.name);
  private readonly prisma = new PrismaClient();

  @Cron(CronExpression.EVERY_5_SECONDS)
  async processOutbox() {
    const messages = await this.prisma.outboxMessage.findMany({
      where: { processedOnUtc: null },
      take: 20,
      orderBy: { occurredOnUtc: 'asc' }
    });

    if (messages.length === 0) return;

    this.logger.log(`Processing ${messages.length} outbox messages...`);

    for (const message of messages) {
      try {
        // Map Domain Event to Integration Event
        const integrationEvent = IntegrationEventMapper.map(message.content);
        
        if (integrationEvent) {
          this.logger.log(`Publishing INTEGRATION EVENT ${integrationEvent.constructor.name}: ${JSON.stringify(integrationEvent)}`);
        } else {
          this.logger.log(`Publishing DOMAIN EVENT ${message.type}: ${JSON.stringify(message.content)}`);
        }

        await this.prisma.outboxMessage.update({
          where: { id: message.id },
          data: { processedOnUtc: new Date() }
        });
      } catch (error) {
        this.logger.error(`Failed to process outbox message ${message.id}: ${error.message}`);
        await this.prisma.outboxMessage.update({
          where: { id: message.id },
          data: { error: error.message }
        });
      }
    }
  }
}
