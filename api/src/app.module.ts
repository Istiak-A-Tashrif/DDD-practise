import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './building-blocks/infrastructure/prisma/prisma.module';
import { EmployerProfileModule } from './modules/employer-profile/employer-profile.module';
import { IdentityAccessModule } from './modules/identity-access/identity-access.module';
import { JobSeekerProfileModule } from './modules/job-seeker-profile/job-seeker-profile.module';

@Module({
  imports: [
    CqrsModule.forRoot(),
    ScheduleModule.forRoot(),
    PrismaModule,
    IdentityAccessModule,
    EmployerProfileModule,
    JobSeekerProfileModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
