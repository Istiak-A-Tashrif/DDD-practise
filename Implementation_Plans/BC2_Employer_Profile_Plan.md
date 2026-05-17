# Implementation Plan: BC-2 Employer Profile Management

This plan outlines the implementation of the `EmployerProfile` module, adhering to the domain design in `BC-02-Employer-Profile-Management.md` and the architectural patterns in `00-Shared-Foundations.md`.

## 🛠 Target Stack Recap
- **Language**: TypeScript
- **Framework**: NestJS
- **ORM**: Prisma
- **Database**: PostgreSQL (Schema: `employer_profile`)
- **Mediator**: NestJS CQRS
- **Testing**: Jest (Unit) + Testcontainers (Integration)

---

## 🏗 Phase 1: Shared Kernel & Module Foundation
Before building BC-2, the shared building blocks must be in place.
- [x] **Shared Kernel**: Implement `Entity<T>`, `AggregateRoot<T>`, `ValueObject`, `Result<T>`, and `DomainEvent` base classes.
- [x] **Module Structure**: Scaffolding the 5 layers:
  - `src/modules/employer-profile/contracts`
  - `src/modules/employer-profile/domain`
  - `src/modules/employer-profile/application`
  - `src/modules/employer-profile/infrastructure`
  - `src/modules/employer-profile/api`

## 💎 Phase 2: Domain Layer (The Core)
Focus on pure business logic and invariants.
- [ ] **Value Objects**: Implement `CompanyName`, `EmailAddress`, `MobileNumber`, `CompanyIdentifier`, `Address`, `VerificationState`, etc., with internal validation factories.
- [ ] **EmployerProfile Aggregate**:
  - Implement `Register`, `Activate`, `CompleteLevel2`, and Verification methods.
  - Enforce status transitions via `VerificationStateMachine`.
  - Handle child entities: `CompanyImage`, `SupplementaryDocument`.
- [ ] **Shortlist Aggregate**: Implement `Create`, `AddCandidate`, and `Rename`.
- [ ] **Domain Services**:
  - `EmployerProfileCompletenessService`: Logic for L1/L2 completeness.
  - `UploadPolicyService`: Enforce file size, format, and count limits.
- [ ] **Testing**: 100% unit test coverage for VOs, aggregates, and state machine transitions.

## ⚙️ Phase 3: Application Layer (Use Cases)
Orchestrate the domain logic and define external requirements.
- [ ] **Port Interfaces**: Define `IdentityProvisioningApi`, `VirusScanner`, and `ObjectStorage`.
- [ ] **Commands & Handlers**:
  - `RegisterEmployer`: Synchronous call to BC-1 (IAM) for credentials, then create profile.
  - `RequestVerification`: Trigger the verification flow.
  - `UploadLogo/Image/Document`: Orchestrate storage, virus scanning, and profile updates.
- [ ] **Queries & Handlers**:
  - `GetMyEmployerProfile`, `GetEmployerDashboard` (from read-model).
  - `GetShortlists`.
- [ ] **Integration Events**: Define integration events in the `Contracts` layer.
- [ ] **Testing**: Handler unit tests with mocked ports and repositories.

## 💾 Phase 4: Infrastructure Layer (Persistence & Integration)
Connect the module to the outside world.
- [ ] **Prisma Schema**: Define the `employer_profile` schema, including `outbox_messages` and `inbox_messages`.
- [ ] **Repositories**: Implement `PrismaEmployerProfileRepository` and `PrismaShortlistRepository`.
- [ ] **Read-Model Projections**:
  - Implement `Inbox` handlers for BC-4, BC-5, and BC-7 events to update `dashboard_*` tables.
- [ ] **Outbox Pattern**: Implement the background relay to publish integration events.
- [ ] **Port Adapters**:
  - `IdentityProvisioningAdapter`: (Stub/Real) implementation to call BC-1.
  - `S3ObjectStorageAdapter`: Implementation for file persistence.
- [ ] **Testing**: Integration tests using a real PostgreSQL container for repository round-trips and event idempotency.

## 🌐 Phase 5: API Layer & Public Surface
Expose the module's functionality.
- [ ] **Controllers**: Implement NestJS controllers for `/api/employers/*`.
- [ ] **Public API**: Implement `EmployerProfilePublicApi` (IsVerified, GetSummary) for other modules to consume.
- [ ] **Module Registration**: Wire everything in `EmployerProfileModule`.
- [ ] **E2E Testing**: Verify the full registration -> activation -> verification flow.

---

## 🚦 Critical Invariants to Verify
1. **Uniqueness**: `CompanyIdentifier` must be unique across the platform.
2. **State Machine**: No profile can be `Verified` without being `Activated` first.
3. **Upload Limits**: Max 5 images and 10 documents per profile.
4. **Security**: Dashboard and profile management must be scoped to the authenticated `UserId`.
