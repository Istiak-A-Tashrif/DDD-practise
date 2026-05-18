import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { OutboxRelay } from './infrastructure/background/outbox-relay';
import { PrismaUserAccountRepository } from './infrastructure/persistence/repositories/prisma-user-account.repository';
import { PrismaOtpChallengeRepository } from './infrastructure/persistence/repositories/prisma-otp-challenge.repository';
import { PrismaRevokedTokenStore } from './infrastructure/persistence/repositories/prisma-revoked-token-store';
import { PrismaAdminActionLogRepository } from './infrastructure/persistence/repositories/prisma-admin-action-log.repository';
import { PrismaUnitOfWork } from './infrastructure/persistence/prisma-unit-of-work';
import { Argon2PasswordHasher } from './infrastructure/adapters/argon2-password-hasher';
import { RS256JwtSigner } from './infrastructure/adapters/rs256-jwt-signer';
import { 
  BreachCheckStubAdapter, 
  OtpDeliveryStubAdapter, 
  TotpProviderStubAdapter, 
  RateLimiterStubAdapter 
} from './infrastructure/adapters/stub-adapters';
import { 
  IdentityProvisioningApiImpl, 
  TokenValidationApiImpl 
} from './infrastructure/adapters/public-api-impl';
import { 
  IdentityProvisioningApiToken, 
  TokenValidationApiToken 
} from './contracts';
import { IdentityAccessController } from './api/controllers/identity-access.controller';
import {
  ProvisionCredentialHandler,
  ActivateAccountHandler,
  ResendActivationOtpHandler,
  LoginWithCredentialsHandler,
  VerifyMfaChallengeHandler,
  EnrollMfaHandler,
  ConfirmMfaEnrollmentHandler,
  DisableMfaHandler,
  RefreshAccessTokenHandler,
  RevokeTokenHandler,
  LogoutAllSessionsHandler,
  RequestPasswordResetHandler,
  VerifyPasswordResetOtpHandler,
  CompletePasswordResetHandler,
  ChangePasswordHandler,
  SuspendUserAccountHandler,
  ReinstateUserAccountHandler,
  DeactivateAccountHandler,
  ReactivateAccountHandler,
  LogoutHandler
} from './application/commands';
import {
  GetMyAccountHandler,
  GetMySessionsHandler,
  GetMfaStatusHandler,
  ListUsersHandler,
  GetUserAsAdminHandler,
  GetAdminActionLogHandler
} from './application/queries';
import { GovernmentIdentityVerifiedInboxHandler } from './infrastructure/inbox/government-identity-verified.handler';

const CommandHandlers = [
  ProvisionCredentialHandler,
  ActivateAccountHandler,
  ResendActivationOtpHandler,
  LoginWithCredentialsHandler,
  VerifyMfaChallengeHandler,
  EnrollMfaHandler,
  ConfirmMfaEnrollmentHandler,
  DisableMfaHandler,
  RefreshAccessTokenHandler,
  RevokeTokenHandler,
  LogoutAllSessionsHandler,
  RequestPasswordResetHandler,
  VerifyPasswordResetOtpHandler,
  CompletePasswordResetHandler,
  ChangePasswordHandler,
  SuspendUserAccountHandler,
  ReinstateUserAccountHandler,
  DeactivateAccountHandler,
  ReactivateAccountHandler,
  LogoutHandler
];

const QueryHandlers = [
  GetMyAccountHandler,
  GetMySessionsHandler,
  GetMfaStatusHandler,
  ListUsersHandler,
  GetUserAsAdminHandler,
  GetAdminActionLogHandler
];

@Module({
  imports: [CqrsModule],
  controllers: [IdentityAccessController],
  providers: [
    OutboxRelay,
    GovernmentIdentityVerifiedInboxHandler,
    ...CommandHandlers,
    ...QueryHandlers,
    {
      provide: 'UserAccountRepository',
      useClass: PrismaUserAccountRepository
    },
    {
      provide: 'OtpChallengeRepository',
      useClass: PrismaOtpChallengeRepository
    },
    {
      provide: 'RevokedTokenStore',
      useClass: PrismaRevokedTokenStore
    },
    {
      provide: 'AdminActionLogRepository',
      useClass: PrismaAdminActionLogRepository
    },
    {
      provide: 'UnitOfWork',
      useClass: PrismaUnitOfWork
    },
    {
      provide: 'PasswordHasher',
      useClass: Argon2PasswordHasher
    },
    {
      provide: 'JwtSigner',
      useClass: RS256JwtSigner
    },
    {
      provide: 'BreachCheckPort',
      useClass: BreachCheckStubAdapter
    },
    {
      provide: 'OtpDeliveryPort',
      useClass: OtpDeliveryStubAdapter
    },
    {
      provide: 'TotpProvider',
      useClass: TotpProviderStubAdapter
    },
    {
      provide: 'RateLimiterPort',
      useClass: RateLimiterStubAdapter
    },
    {
      provide: IdentityProvisioningApiToken,
      useClass: IdentityProvisioningApiImpl
    },
    {
      provide: TokenValidationApiToken,
      useClass: TokenValidationApiImpl
    }
  ],
  exports: [
    'UserAccountRepository',
    'OtpChallengeRepository',
    'RevokedTokenStore',
    'AdminActionLogRepository',
    'UnitOfWork',
    'PasswordHasher',
    'JwtSigner',
    'BreachCheckPort',
    'OtpDeliveryPort',
    'TotpProvider',
    'RateLimiterPort',
    IdentityProvisioningApiToken,
    TokenValidationApiToken
  ]
})
export class IdentityAccessModule {}
