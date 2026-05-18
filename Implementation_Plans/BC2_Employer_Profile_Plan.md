# Implementation Plan: BC-2 Employer Profile Management

This plan outlines the implementation of the `EmployerProfile` module, adhering to the domain design in `BC-02-Employer-Profile-Management.md` and the architectural patterns in `00-Shared-Foundations.md`.

> **Status (~72%):** Rich domain (profile + shortlist), Prisma persistence, outbox, public API, BC-1 identity adapter, core registration/L2/verification flows, upload logo/image, shortlist create. Remaining: full upload/document CRUD, shortlist rename/delete/candidates, dashboard read-model inbox projections, integration tests, expanded HTTP surface.

## 🛠 Target Stack Recap
- **Language**: TypeScript
- **Framework**: NestJS
- **ORM**: Prisma
- **Database**: PostgreSQL (Schema: `employer_profile`)
- **Mediator**: NestJS CQRS
- **Testing**: Jest (Unit) + Testcontainers (Integration)

---

## 🏗 Phase 1: Shared Kernel & Module Foundation
- [x] **Shared Kernel**: `Entity`, `AggregateRoot`, `ValueObject`, `Result`, `DomainEvent`
- [x] **Module Structure**: 5 layers including `contracts/`
- [x] **Module Registration**: `EmployerProfileModule` in `AppModule`

## 💎 Phase 2: Domain Layer (The Core)
- [x] **Value Objects**: `CompanyName`, `EmailAddress`, `MobileNumber`, `CompanyIdentifier`, `Address`, `VerificationState`, etc.
- [x] **EmployerProfile Aggregate**: register, activate, L2, verification, uploads, suspend/reinstate/deactivate
- [x] **Shortlist Aggregate**: create, add/remove candidate, rename, delete
- [x] **Domain Services**: `EmployerProfileCompletenessService`, `UploadPolicyService`, `VerificationStateMachine`
- [x] **Testing**: 32 domain tests (profile, shortlist, VOs, services)

## ⚙️ Phase 3: Application Layer (Use Cases)
- [x] **Port Interfaces**: `IdentityProvisioningApi`, `VirusScanner`, `ObjectStorage`
- [x] **Commands** (partial):
  - [x] `RegisterEmployer`, `CompleteEmployerLevel2`, `RequestEmployerVerification`
  - [x] `UploadEmployerLogo`, `UploadCompanyImage`, `CreateShortlist`
  - [ ] `RemoveCompanyImage`, `UploadEmployerDocument`, `RemoveEmployerDocument`
  - [ ] `RenameShortlist`, `DeleteShortlist`, `AddCandidateToShortlist`, `RemoveCandidateFromShortlist`
  - [ ] `UpdateEmployerProfile`, approve/reject/resubmit verification (admin)
- [x] **Queries** (partial):
  - [x] `GetMyEmployerProfile`
  - [ ] `GetEmployerVerificationStatus`, `GetEmployerDashboard`, `GetShortlists`, `GetShortlist`, `GetPublicEmployerProfile`
- [x] **Integration Events**: `contracts/integration-events.ts`
- [ ] **Application handler tests**

## 💾 Phase 4: Infrastructure Layer (Persistence & Integration)
- [x] **Prisma Schema**: `employer_profile` + outbox/inbox + `dashboard_postings`
- [x] **Repositories**: `PrismaEmployerProfileRepository`, `PrismaShortlistRepository`
- [x] **Outbox Pattern**: `OutboxRelay`
- [x] **Port Adapters**: real `IdentityProvisioningAdapter` → BC-1; storage/virus stubs
- [ ] **Read-Model Projections**: inbox handlers for BC-4/BC-5/BC-7 → dashboard tables
- [ ] **Integration tests** (Testcontainers)

## 🌐 Phase 5: API Layer & Public Surface
- [x] **Controllers** (partial): `POST register`, `GET me`, `PUT me/level2`, `POST me/verification/request`
- [ ] **Remaining routes**: uploads, documents, shortlists, dashboard, public profile, admin verification
- [x] **Public API**: `EmployerProfilePublicApi` (`isVerified`, `getSummary`)
- [x] **Module Registration**: wired with `IdentityAccessModule`
- [ ] **E2E Testing**

---

## 🚦 Critical Invariants to Verify
1. **Uniqueness**: `CompanyIdentifier` unique (pre-check in register handler).
2. **State Machine**: Verified only after activation path.
3. **Upload Limits**: Enforced in `UploadPolicyService` + aggregate.
4. **Security**: Scope operations to authenticated `UserId` (header/guard TBD).

---

## 📎 References
- `Vault/Handover_Packages/BC-02-Employer-Profile-Management.md`
- `Vault/Handover_Packages/00-Shared-Foundations.md`
