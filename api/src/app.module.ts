import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './building-blocks/infrastructure/prisma/prisma.module';
import { EmployerProfileModule } from './modules/employer-profile/employer-profile.module';
import { IdentityAccessModule } from './modules/identity-access/identity-access.module';

@Module({
  imports: [
    CqrsModule.forRoot(),
    ScheduleModule.forRoot(),
    PrismaModule,
    EmployerProfileModule,
    IdentityAccessModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
