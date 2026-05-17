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
    try {
      const messages = await this.prisma.identityAccessOutboxMessage.findMany({
        where: { processedOnUtc: null },
        take: 20,
        orderBy: { occurredOnUtc: 'asc' }
      });

      if (messages.length === 0) return;

      this.logger.log(`Processing ${messages.length} identity-access outbox messages...`);

      for (const message of messages) {
        try {
          const integrationEvent = IntegrationEventMapper.map(message.content);
          
          if (integrationEvent) {
            this.logger.log(
              `[OUTBOX] Publishing INTEGRATION EVENT ${integrationEvent.constructor.name}: ${JSON.stringify(
                integrationEvent
              )}`
            );
          } else {
            this.logger.log(
              `[OUTBOX] Publishing DOMAIN EVENT ${message.type}: ${JSON.stringify(message.content)}`
            );
          }

          await this.prisma.identityAccessOutboxMessage.update({
            where: { id: message.id },
            data: { processedOnUtc: new Date() }
          });
        } catch (error: any) {
          this.logger.error(`Failed to process outbox message ${message.id}: ${error.message}`);
          await this.prisma.identityAccessOutboxMessage.update({
            where: { id: message.id },
            data: { error: error.message }
          });
        }
      }
    } catch (globalError: any) {
      this.logger.error(`Error querying identity-access outbox messages: ${globalError.message}`);
    }
  }
}
