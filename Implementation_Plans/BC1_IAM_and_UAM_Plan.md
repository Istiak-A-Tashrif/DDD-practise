# Implementation Plan: BC-1 Identity and Access Management (IAM & UAM)

This plan outlines the implementation of the `IdentityAccess` module, adhering to the domain design in `BC-01-IAM-and-UAM.md` and the modular monolith architecture in `00-Shared-Foundations.md`.

> **Status (~88%):** Module is registered in `AppModule`, domain + 19 command handlers + 6 query handlers + Prisma persistence + outbox relay + public OHS APIs are implemented. HTTP surface covers login, activation, MFA, tokens, password flows, account queries, and admin actions. Remaining: full auth guards/RBAC, OAuth token command, integration/E2E tests, broader domain test matrix.

## 🛠 Target Stack Recap
- **Language**: TypeScript
- **Framework**: NestJS
- **ORM**: Prisma
- **Database**: PostgreSQL (Schema: `identity_access`)
- **Mediator**: NestJS CQRS (`CqrsModule`)
- **Testing**: Jest (Unit) + Containerized PostgreSQL (Integration)

---

## 🏗 Phase 1: Module Scaffolding & Foundation
- [x] **Directory Scaffolding**: 5 layers under `src/modules/identity-access/` including `contracts/`
- [x] **Prisma Configuration**: `identity_access` in multi-schema `prisma/schema.prisma`
- [x] **Core Base Imports**: Shared kernel from `src/building-blocks/domain`
- [x] **Module Registration**: `IdentityAccessModule` in `AppModule`

---

## 💎 Phase 2: Domain Layer (Aggregates, VOs & Services)
- [x] **Value Objects**: `EmailAddress`, `MobileNumber`, `PasswordHash`, `Credential`, `LockState`, `MfaConfiguration`, `RawPassword`, `AccessTokenSpec`, `DeviceFingerprint`
- [x] **UserAccount Aggregate & Children**: `Session`, `TrustedDevice`, `BackupCode`, `PasswordResetToken`
- [x] **OtpChallenge Aggregate**: lifecycle + attempt limits
- [x] **AdminActionLog**: append-only `Record()` factory
- [x] **Domain Services**: `PasswordPolicyService`, `PermissionResolver`, `TokenClaimsBuilder`, `AccountStateMachine`
- [ ] **Domain Unit Tests**: `user-account.spec.ts`, `otp-challenge.spec.ts` exist; expand to full §13.1 matrix

---

## ⚙️ Phase 3: Application Layer (Use Cases & Port Interfaces)
- [x] **Port Interfaces**: `PasswordHasher`, `BreachCheckPort`, `JwtSigner`, `OtpDeliveryPort`, `TotpProvider`, `RateLimiterPort`
- [x] **Commands & Handlers** (19): provision, activate, login, MFA, tokens, password reset/change, admin suspend/reinstate/deactivate/reactivate, logout, logout-all
- [x] **Queries & Handlers** (6): `GetMyAccount`, `GetMySessions`, `GetMfaStatus`, `ListUsers`, `GetUserAsAdmin`, `GetAdminActionLog`
- [x] **Command Validators**: `class-validator` on API DTOs (`identity-access.dtos.ts`)
- [ ] **Application Unit Tests**: handler tests with mocked ports

---

## 💾 Phase 4: Infrastructure Layer (Persistence, Adapters & Relay)
- [x] **Database Schema**: `user_accounts`, sessions, MFA children, OTP, admin log, outbox/inbox
- [x] **Prisma Repositories**: `PrismaUserAccountRepository`, `PrismaOtpChallengeRepository`, `PrismaAdminActionLogRepository`, `PrismaRevokedTokenStore`
- [x] **PrismaUnitOfWork**: transactional save + outbox writes
- [x] **Security Adapters**: `Argon2idPasswordHasher`, `RS256JwtSigner`
- [x] **Dev Stubs**: rate limiter, OTP delivery, TOTP, breach check
- [x] **Outbox Relay**: `OutboxRelay` background job
- [x] **Inbox Handlers** (partial): `GovernmentIdentityVerifiedInboxHandler`
- [ ] **Integration Testing**: Testcontainers for repo round-trip, outbox atomicity, inbox idempotency

---

## 🌐 Phase 5: API Layer, Controllers & Public API
- [x] **HTTP Controllers**: `/api/identity/*` — login, activate, MFA enroll/confirm/disable/verify, token refresh/revoke, logout, password flows, `GET me`, sessions, MFA status, admin user ops, audit log (legacy alias routes retained)
- [x] **Public OHS APIs**: `IdentityProvisioningApiImpl`, `TokenValidationApiImpl` exported
- [ ] **Auth guards / RBAC**: use `TokenValidationApi` on protected routes (currently `x-user-id` header dev fallback)
- [ ] **E2E Integration**: full register → activate → login → admin journey

---

## 🚦 Critical Business Invariants to Verify (Definition of Done)
1. **Plaintext Passwords**: Never persisted; `argon2id` only.
2. **Account Status Machine**: Strict transitions enforced in domain.
3. **No-Enumeration Security**: Generic errors on login/reset.
4. **Session Lock-Outs**: Suspend/deactivate/password change revokes sessions.
5. **Admin Audits**: Admin actions logged (view audit on `GetUserAsAdmin`).

---

## 📎 References
- `Vault/Handover_Packages/BC-01-IAM-and-UAM.md`
- `Vault/Handover_Packages/00-Shared-Foundations.md`
