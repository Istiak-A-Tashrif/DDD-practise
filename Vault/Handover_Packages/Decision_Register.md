---
title: "Handover Decision Register"
type: decision-register
document_version: 1.0.0
status: approved-for-implementation
owner: Platform Architecture
reviewer: Tech Lead
generated: 2026-07-26
last_reviewed: 2026-07-26
related:
  - "[[00-Shared-Foundations]]"
  - "[[Event_Catalog]]"
  - "[[Saga_Catalog]]"
tags:
  - handover-package
  - decisions
---

# Handover Decision Register

| ID | Decision | Status | Affected artifacts |
|---|---|---|---|
| ADR-HO-001 | Aggregate changes, audit/inbox writes, and outbox rows share one transaction; external effects occur after commit. | Accepted | Shared foundations, all BCs |
| ADR-HO-002 | OTP generation/validation belongs to BC-1; delivery/compliance belongs to BC-9 through encrypted `OtpRequested`. | Accepted | BC-1, BC-9, Event Catalog |
| ADR-HO-003 | Job postings always expire at their deadline in MVP; no `AutoCloseEnabled` field or UI toggle. | Accepted | BC-4 |
| ADR-HO-004 | Event compatibility uses versioned envelopes, additive-compatible evolution, a migration window for breaking versions, inbox dedupe, and dead-letter replay. | Accepted | Shared foundations, Event Catalog |
| ADR-HO-005 | Raw system metrics come from the host observability adapter; no Telemetry bounded context is introduced for MVP. | Accepted | BC-10, Event Catalog |
| ADR-HO-006 | Cross-context workflows with timeout, progress, or compensation use the persisted process managers in `Saga_Catalog`. | Accepted | Participating BCs |
| ADR-HO-007 | Resume parsing orchestration remains in BC-3; BC-7 consumes confirmed parsed facts for matching. | Accepted for MVP | BC-3, BC-7 |
| ADR-HO-008 | Content categories/help topics remain local to BC-12; labor-market skill/occupation/industry taxonomies remain in BC-11. | Accepted | BC-11, BC-12 |
| ADR-HO-009 | Published events minimize PII; restricted secrets and raw government identifiers are prohibited. OTP delivery material is the sole approved encrypted restricted payload. | Accepted | All event publishers |

## Remaining non-blocking decisions

| ID | Question | Owner | Due |
|---|---|---|---|
| ADR-HO-010 | Select exact Node.js, NestJS, Prisma, PostgreSQL, and dependency versions in the repository lockfile and deployment image. | Tech Lead | Before the first production deployment |
| ADR-HO-011 | Select the production message transport and dead-letter operational tooling. | Platform Engineering | Before cross-process deployment |
| ADR-HO-012 | Confirm jurisdiction-specific retention durations, SMS quiet hours, and consent wording with legal/compliance. | Product + Legal | Before production data or messages |

No item above blocks domain implementation. If a remaining decision changes a public contract, update all affected artifacts atomically.

