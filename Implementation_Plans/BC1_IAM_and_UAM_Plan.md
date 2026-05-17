# Implementation Plan: BC-1 Identity and Access Management (IAM & UAM)

This plan outlines the implementation of the `IdentityAccess` module, adhering to the domain design in `BC-01-IAM-and-UAM.md` and the modular monolith architecture in `00-Shared-Foundations.md`.

## 🛠 Target Stack Recap
- **Language**: TypeScript
- **Framework**: NestJS
- **ORM**: Prisma
- **Database**: PostgreSQL (Schema: `identity_access`)
- **Mediator**: NestJS CQRS (`CqrsModule`)
- **Testing**: Jest (Unit) + Containerized PostgreSQL (Integration)

---

## 🏗 Phase 1: Module Scaffolding & Foundation
Set up the files and directories and add database support for the `identity_access` schema.
- [ ] **Directory Scaffolding**: Create the 5 Clean Architecture layers under `src/modules/identity-access/`:
  - `src/modules/identity-access/contracts/` (Integration Events & Public APIs)
  - `src/modules/identity-access/domain/` (Aggregates, VOs, Services, Events)
  - `src/modules/identity-access/application/` (Commands, Queries, Ports, DTOs)
  - `src/modules/identity-access/infrastructure/` (Prisma Repos, Adapters, Outbox/Inbox Relay)
  - `src/modules/identity-access/api/` (NestJS Controllers)
- [ ] **Prisma Configuration**:
  - Update `prisma/schema.prisma` to include `identity_access` in the `schemas` list:
    ```prisma
    previewFeatures = ["multiSchema"]
    schemas         = ["employer_profile", "identity_access"]
    ```
- [ ] **Core Base Imports**: Verify integration with shared kernel types (`Entity`, `AggregateRoot`, `ValueObject`, `Result`, `DomainEvent` from `src/building-blocks/domain`).

---

## 💎 Phase 2: Domain Layer (Aggregates, VOs & Services)
Implement rich domain structures with absolute isolation from persistence and framework frameworks.
- [ ] **Value Objects**:
  - `EmailAddress`: RFC 5322 regex validation, lower-cased on creation.
  - `MobileNumber`: E.164 verification, region support (default `+880`).
  - `PasswordHash`: Holds hash algorithm (`argon2id`) and hashed value.
  - `Credential`: Combines `EmailAddress`, `MobileNumber`, and `PasswordHash`.
  - `LockState`: Controls failed login/OTP counters, locks, and automatic expiry.
  - `MfaConfiguration`: Enforces enabling invariant (`Enabled => Method != None && SecretRef != null`).
  - `RawPassword`: Enforces character classes and length policy (transient value object).
  - `AccessTokenSpec` & `DeviceFingerprint`.
- [ ] **UserAccount Aggregate & Children**:
  - Root: `UserAccount` wrapping `UserAccountId` (strong-typed platform `UserId`).
  - Invariant Status State Machine: `PendingActivation ↔ Active ↔ Suspended`, and `Active → Deactivated` (soft delete).
  - Child Entities:
    - `Session` (controls absolute expire, inactivity TTL, and rotation token hashing).
    - `TrustedDevice` & `BackupCode` (holds single-use hashes).
    - `PasswordResetToken` (holds single-use hashes, at most one active token).
- [ ] **OtpChallenge Aggregate**:
  - Root: `OtpChallenge` wrapping `OtpChallengeId`.
  - Distinct short lifecycle (`Issued → Verified | Expired | Locked`).
  - Keeps track of attempt limits: Activation (5 attempts), MFA and Reset (3 attempts).
- [ ] **AdminActionLog**:
  - Append-only log entity with single `Record()` factory; immutable.
- [ ] **Domain Services**:
  - `PasswordPolicyService`: Validates raw password rules (min 10 chars, 3/4 char classes).
  - `PermissionResolver`: Maps `UserRole` to baseline permission lists and unions explicit overrides.
  - `TokenClaimsBuilder`: Prepares JWT claims safely.
  - `AccountStateMachine`: Enforces strict lifecycle state transition matrix.
- [ ] **Domain Unit Tests**: 100% test coverage for aggregates, VOs, state machines, and services.

---

## ⚙️ Phase 3: Application Layer (Use Cases & Port Interfaces)
Implement command/query routing using NestJS CQRS, validation, and define port boundaries.
- [ ] **Port Interfaces**:
  - `PasswordHasher`: Hashing and constant-time verification.
  - `BreachCheckPort`: Check passwords against known breach corpus.
  - `JwtSigner`: Handles JWT signing/verification (`RS256`).
  - `OtpDeliveryPort`: Relays activation and reset codes.
  - `TotpProvider`: Generates secrets and verifies RFC 6238 TOTP codes.
  - `RateLimiterPort`: Throttling support.
- [x] **Commands & Handlers**:
  - [x] `ProvisionCredentialCommand` (The implementation behind `IdentityProvisioningApi`).
  - [x] `ActivateAccountCommand` & `ResendActivationOtpCommand`.
  - [x] `LoginWithCredentialsCommand` (IP throttling, credentials verification, MFA check, session creation).
  - [x] `VerifyMfaChallengeCommand` & `EnrollMfaCommand` & `ConfirmMfaEnrollmentCommand` & `DisableMfaCommand`.
  - [x] `RefreshAccessTokenCommand` & `RevokeTokenCommand` & `LogoutCommand` & `LogoutAllSessionsCommand`.
  - [x] Password Reset Commands (`RequestPasswordReset`, `VerifyPasswordResetOtp`, `CompletePasswordReset`, `ChangePassword`).
  - [x] Admin Commands (Suspend, Reinstate, Deactivate, Reactivate).
- [ ] **Queries & Handlers**:
  - `GetMyAccountQuery`, `GetMySessionsQuery`, `GetMfaStatusQuery`.
  - `ListUsersQuery`, `GetUserAsAdminQuery`, `GetAdminActionLogQuery`.
  - `ValidateTokenQuery` (The implementation behind `TokenValidationApi`).
- [ ] **Command Validators**: Implement `class-validator` decorators to validate payloads at the boundary.
- [ ] **Application Unit Tests**: Test handlers with mocked port adapters and repositories.

---

## 💾 Phase 4: Infrastructure Layer (Persistence, Adapters & Relay)
Translate domain-driven schemas and entities to database rows and configure outbox delivery.
- [ ] **Database Schema Mappings**:
  - Define relational tables under schema `identity_access`: `user_accounts`, `sessions`, `trusted_devices`, `backup_codes`, `password_reset_tokens`, `otp_challenges`, `revoked_tokens`, `admin_action_log`.
  - Add standard `outbox_messages` and `inbox_messages` to the schema.
- [ ] **Prisma Repositories**:
  - Implement `PrismaUserAccountRepository` (maps child entities and VOs cleanly to JSON columns).
  - Implement `PrismaOtpChallengeRepository`, `PrismaAdminActionLogRepository`, and `PrismaRevokedTokenStore`.
  - Implement `PrismaUnitOfWork` (commits both the entity state changes and outbox messages in a single transaction).
- [ ] **Security & Token Adapters**:
  - `Argon2idPasswordHasher`: Real `argon2` implementation.
  - `JwtSignerAdapter`: Real `RS256` signing using local file keys.
- [ ] **Dev Stubs / Adapters**:
  - Implement memory-counter rate limiters, SMS/email logging stubs, TOTP app validators, and a k-anonymity mock breach list.
- [ ] **Integration Mechanics**:
  - Background Outbox Relay: Regularly polls and publishes pending outbox integration events.
  - Inbox Handlers:
    - Consume `IdentityVerifiedByGovernmentIntegrationEvent` and update user profile.
    - Consume `IdentityVerificationFailedIntegrationEvent` and write internal log.
- [ ] **Integration Testing**: Spin up database to run schema migration, verify repository transaction rolls, and validate inbox idempotency.

---

## 🌐 Phase 5: API Layer, Controllers & Public API
Expose HTTP routes and complete cross-module integration contracts.
- [x] **HTTP Controllers**:
  - [x] Map route `/api/identity/*` with anonymous access on public routes (login, register, reset, activate).
  - [x] Enforce authentication guards and RBAC checks using token verification on protected routes.
- [x] **Public OHS API implementations**:
  - `IdentityProvisioningApiImpl`: Implements `ProvisionCredential` for synchronous registration in other contexts.
  - `TokenValidationApiImpl`: Implements `Validate` for the host's auth gateway middleware.
- [ ] **E2E Integration & Verification**:
  - Wire all parts into the `IdentityAccessModule`.
  - Run full E2E journeys: register through `IdentityProvisioningApi` -> activate via OTP -> login -> access protected resources -> verify admin dashboard and audit logs.

---

## 🚦 Critical Business Invariants to Verify (Definition of Done)
1. **Plaintext Passwords**: Must *never* be persisted; only hashed using `argon2id`.
2. **Account Status Machine**: Strict status transitions (`PendingActivation → Active`, etc.).
3. **No-Enumeration Security**: Returns a generic `E-LOGIN-INVALID-CREDENTIALS` error for login or password reset requests regardless of whether a user exists.
4. **Session Lock-Outs**: Suspending an account, deactivating it, or updating a password must immediately revoke all active sessions.
5. **Admin Audits**: *Every* administrative action must commit an `AdminActionLog` record in the same unit-of-work transaction.
