import { Injectable } from '@nestjs/common';
import { IUnitOfWork } from '../../application/ports/repositories.port';

@Injectable()
export class UnitOfWork implements IUnitOfWork {
  async saveChanges(): Promise<void> {
    // In a real implementation using Prisma, this would commit the current transaction
    // and dispatch any collected domain and integration events via the outbox.
    console.log('[UnitOfWork] Changes saved and events dispatched.');
  }
}
