import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { PrismaClient } from '@prisma/client';
import { EmployerProfileController } from './api/controllers/employer-profile.controller';
import { RegisterEmployerHandler } from './application/commands/register-employer.handler';
import { CompleteEmployerLevel2Handler } from './application/commands/complete-employer-l2.handler';
import { RequestEmployerVerificationHandler } from './application/commands/request-verification.handler';
import { GetMyEmployerProfileHandler } from './application/queries/get-my-profile.handler';
import { PrismaEmployerProfileRepository } from './infrastructure/persistence/repositories/prisma-employer-profile.repository';
import { PrismaShortlistRepository } from './infrastructure/persistence/repositories/prisma-shortlist.repository';
import { PrismaUnitOfWork } from './infrastructure/persistence/prisma-unit-of-work';
import { 
  IdentityProvisioningStubAdapter, 
  VirusScannerStubAdapter, 
  ObjectStorageStubAdapter 
} from './infrastructure/adapters/stub-adapters';
import { EmployerProfilePublicApiImpl } from './infrastructure/adapters/public-api-impl';
import { EmployerProfilePublicApi } from './contracts/api/public-api';
import { OutboxRelay } from './infrastructure/background/outbox-relay';

const CommandHandlers = [
  RegisterEmployerHandler,
  CompleteEmployerLevel2Handler,
  RequestEmployerVerificationHandler,
];

const QueryHandlers = [
  GetMyEmployerProfileHandler,
];

import { IdentityAccessModule } from '../identity-access/identity-access.module';

@Module({
  imports: [CqrsModule, IdentityAccessModule],
  controllers: [EmployerProfileController],
  providers: [
    OutboxRelay,
    ...CommandHandlers,
    ...QueryHandlers,
    {
      provide: 'EmployerProfileRepository',
      useClass: PrismaEmployerProfileRepository,
    },
    {
      provide: 'ShortlistRepository',
      useClass: PrismaShortlistRepository,
    },
    {
      provide: 'UnitOfWork',
      useClass: PrismaUnitOfWork,
    },
    {
      provide: 'IdentityProvisioningApi',
      useClass: IdentityProvisioningStubAdapter,
    },
    {
      provide: 'VirusScanner',
      useClass: VirusScannerStubAdapter,
    },
    {
      provide: 'ObjectStorage',
      useClass: ObjectStorageStubAdapter,
    },
    {
      provide: EmployerProfilePublicApi,
      useClass: EmployerProfilePublicApiImpl,
    },
    // Aliases to allow injections using interfaces names or tokens
    {
      provide: 'EmployerProfilePublicApi',
      useExisting: EmployerProfilePublicApi,
    }
  ],
  exports: [EmployerProfilePublicApi],
})
export class EmployerProfileModule {}
