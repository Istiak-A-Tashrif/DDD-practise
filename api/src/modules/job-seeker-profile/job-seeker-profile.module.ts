import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { JobSeekerProfileController } from './api/job-seeker-profile.controller';
import { RegisterJobSeekerCommandHandler } from './application/use-cases/commands/register-job-seeker.command';
import { AddEducationEntryCommandHandler } from './application/use-cases/commands/add-education-entry.command';
import { JobSeekerProfileRepository } from './infrastructure/persistence/job-seeker-profile.repository';
import { UnitOfWork } from './infrastructure/persistence/unit-of-work';
import { IdentityProvisioningApiStub } from './infrastructure/adapters/identity-provisioning.stub';

// Typically these would be mapped via provider tokens matching the interface symbols.
const CommandHandlers = [RegisterJobSeekerCommandHandler, AddEducationEntryCommandHandler];

@Module({
  imports: [CqrsModule],
  controllers: [JobSeekerProfileController],
  providers: [
    ...CommandHandlers,
    { provide: 'IJobSeekerProfileRepository', useClass: JobSeekerProfileRepository },
    // Mock history repository just to allow the module to instantiate
    { provide: 'IProfileHistoryRepository', useValue: { add: jest.fn(), getByProfileId: jest.fn(), update: jest.fn() } },
    { provide: 'IUnitOfWork', useClass: UnitOfWork },
    { provide: 'IIdentityProvisioningApi', useClass: IdentityProvisioningApiStub }
  ],
})
export class JobSeekerProfileModule {}
