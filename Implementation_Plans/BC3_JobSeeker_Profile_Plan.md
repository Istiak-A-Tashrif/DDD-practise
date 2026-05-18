# Implementation Plan: BC-3 JobSeeker Profile

This plan outlines the implementation of the `JobSeekerProfile` module, adhering to the domain design in `BC-03-JobSeeker-Profile.md` and the architectural patterns in `00-Shared-Foundations.md`.

> **Status (~58%):** Full `JobSeekerProfile` and `Resume` domain behaviors, 5 queries, register + add-education commands, in-memory repos, BC-1 identity adapter, public API, inbox handler for activation, Prisma schema stub, module in `AppModule`. Remaining: remaining command handlers, Prisma repositories, full HTTP routes, integration/outbox wiring, test matrix §13.

## 🛠 Target Stack Recap
- **Language**: TypeScript
- **Framework**: NestJS
- **ORM**: Prisma
- **Database**: PostgreSQL (Schema: `job_seeker_profile`)
- **Mediator**: NestJS CQRS (`CqrsModule`)
- **Testing**: Jest (Unit) + Containerized PostgreSQL (Integration)

---

## 🏗 Phase 1: Module Scaffolding & Foundation
- [x] **Directory Scaffolding**: domain, application, infrastructure, api
- [x] **contracts/**: `JobSeekerProfilePublicApi` + token
- [x] **Prisma Configuration** (partial): `job_seeker_profile` schema + `job_seeker_profiles` + outbox/inbox tables in `prisma/schema.prisma`
- [ ] **Prisma repositories**: still in-memory; map full child tables per §11.1
- [x] **Core Base Imports**: shared kernel
- [x] **Module Registration**: `JobSeekerProfileModule` in `AppModule`
- [x] **DI Conventions**: `@Inject` on handlers; removed `jest.fn()` from module

---

## 💎 Phase 2: Domain Layer (Aggregates, VOs & Services)

### Value Objects
- [x] All VOs from handover §5.4 implemented
- [ ] **VO unit tests** for full §13.1 matrix (only `EmailAddress` today)

### Aggregates
- [x] **`JobSeekerProfile`**: full §6.1 behaviors (register, lifecycle, L2, skills, docs, visibility, sharing, verification, completeness)
- [x] **`Resume`**: full §6.3 lifecycle (upload, scan, parse, confirm, supersede)
- [x] **`ProfileHistory`**: start, append, purge

### Domain Services
- [x] `ProfileCompletenessCalculator`, `PublicSlugGenerator`, `ResumeReplacementService`
- [x] `ResumeToProfileMerger` (partial-merge semantics)

### Domain Events
- [x] Integration + internal events defined

### Domain Unit Tests (§13.1)
- [x] Basic status machine tests
- [ ] Full matrix (L2 flip, sharing at 100%, skill rules, resume machine, etc.)

---

## ⚙️ Phase 3: Application Layer

### Port Interfaces
- [x] All ports defined; stubs for virus, storage, QR, taxonomy, resume parser
- [x] `IdentityProvisioningAdapter` → BC-1

### Commands & Handlers (§10.1)
- [x] `RegisterJobSeekerCommand`
- [x] `AddEducationEntryCommand` (uses `profile.addEducation`)
- [ ] Remaining commands: experience, skills, preferences, resume upload/confirm, documents, visibility, sharing, restore, self-attest

### Queries & Handlers (§10.2)
- [x] `GetMyProfile`, `GetProfileCompleteness`, `GetResumeParseStatus`, `GetEditHistory`, `GetPublicProfile`

### Consumed Integration Events
- [x] `UserAccountActivatedInboxHandler` → `profile.Activate()`
- [ ] Deactivate, reinstate, government identity, education verified, taxonomy updated

### Application Unit Tests
- [x] `RegisterJobSeekerCommand` (happy path + duplicate)
- [ ] Upload resume, public sharing, restore version, validators

---

## 💾 Phase 4: Infrastructure Layer
- [x] In-memory `JobSeekerProfileRepository`, `ResumeRepository`, `ProfileHistoryRepository`
- [x] External stubs (virus, storage, QR, taxonomy, parser)
- [x] `JobSeekerProfilePublicApiImpl`
- [ ] `PrismaJobSeekerProfileRepository` + child collections
- [ ] Outbox/inbox transactional wiring in `UnitOfWork`
- [ ] Integration tests §13.3

---

## 🌐 Phase 5: API Layer
- [x] `POST /api/job-seekers/register`
- [x] `GET /api/job-seekers/me`, `/me/completeness`, `POST /me/education`, `/me/resume/status`, `/me/history`
- [x] `GET /p/:slug` (anonymous)
- [ ] Remaining §12 routes (experience, skills, uploads, sharing CRUD, restore)
- [x] Public API exported
- [x] Module wired in `AppModule`

---

## 🧪 Phase 6: Testing & Definition of Done
- [ ] §13.1–§13.3 complete
- [ ] §14.2 story AC checklist

---

## 🚦 Critical Business Invariants
1. No credentials in BC-3 — delegates to BC-1.
2. Status machine enforced on aggregate.
3. L2 gate via `isLevel2Complete`.
4. Aggregate encapsulation — handlers use root methods.
5. Public sharing at 100% + Active only.

---

## 📋 Suggested Next Steps
1. Add remaining command handlers + controller routes.
2. Prisma repositories + outbox in `UnitOfWork`.
3. Expand domain/application tests per §13.
4. Wire remaining inbox handlers.

---

## 📎 References
- `Vault/Handover_Packages/BC-03-JobSeeker-Profile.md`
- `Vault/Handover_Packages/00-Shared-Foundations.md`
