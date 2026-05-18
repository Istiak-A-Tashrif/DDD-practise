import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { JobSeekerProfileController } from './api/job-seeker-profile.controller';
import { RegisterJobSeekerCommandHandler } from './application/use-cases/commands/register-job-seeker.command';
import { AddEducationEntryCommandHandler } from './application/use-cases/commands/add-education-entry.command';
import { JobSeekerProfileRepository } from './infrastructure/persistence/job-seeker-profile.repository';
import { InMemoryProfileHistoryRepository } from './infrastructure/persistence/profile-history.repository';
import { InMemoryResumeRepository } from './infrastructure/persistence/resume.repository';
import { UnitOfWork } from './infrastructure/persistence/unit-of-work';
import { IdentityProvisioningAdapter } from './infrastructure/adapters/identity-provisioning.adapter';
import {
  VirusScannerStub,
  ObjectStorageStub,
  QrCodeGeneratorStub,
  TaxonomyApiStub,
  ResumeParserStubAdapter,
} from './infrastructure/adapters/external-stubs';
import { JobSeekerProfilePublicApiImpl } from './infrastructure/adapters/public-api-impl';
import { JobSeekerProfilePublicApi, JobSeekerProfilePublicApiToken } from './contracts/job-seeker-profile-public-api';
import {
  GetMyProfileHandler,
  GetProfileCompletenessHandler,
  GetResumeParseStatusHandler,
  GetPublicProfileHandler,
  GetEditHistoryHandler,
} from './application/use-cases/queries/profile.queries';
import { UserAccountActivatedInboxHandler } from './infrastructure/inbox/user-account-activated.handler';
import { IdentityAccessModule } from '../identity-access/identity-access.module';

const CommandHandlers = [RegisterJobSeekerCommandHandler, AddEducationEntryCommandHandler];
const QueryHandlers = [
  GetMyProfileHandler,
  GetProfileCompletenessHandler,
  GetResumeParseStatusHandler,
  GetPublicProfileHandler,
  GetEditHistoryHandler,
];

@Module({
  imports: [CqrsModule, IdentityAccessModule],
  controllers: [JobSeekerProfileController],
  providers: [
    ...CommandHandlers,
    ...QueryHandlers,
    UserAccountActivatedInboxHandler,
    { provide: 'IJobSeekerProfileRepository', useClass: JobSeekerProfileRepository },
    { provide: 'IProfileHistoryRepository', useClass: InMemoryProfileHistoryRepository },
    { provide: 'IResumeRepository', useClass: InMemoryResumeRepository },
    { provide: 'IUnitOfWork', useClass: UnitOfWork },
    { provide: 'IIdentityProvisioningApi', useClass: IdentityProvisioningAdapter },
    { provide: 'IVirusScanner', useClass: VirusScannerStub },
    { provide: 'IObjectStorage', useClass: ObjectStorageStub },
    { provide: 'IQrCodeGenerator', useClass: QrCodeGeneratorStub },
    { provide: 'ITaxonomyApi', useClass: TaxonomyApiStub },
    { provide: 'IResumeParser', useClass: ResumeParserStubAdapter },
    { provide: JobSeekerProfilePublicApiToken, useClass: JobSeekerProfilePublicApiImpl },
    { provide: JobSeekerProfilePublicApi, useExisting: JobSeekerProfilePublicApiToken },
  ],
  exports: [JobSeekerProfilePublicApiToken, JobSeekerProfilePublicApi],
})
export class JobSeekerProfileModule {}
