---
title: "Handover Packages — Delivery Index"
type: handover-index
document_version: 1.0.0
status: approved-for-implementation
owner: Platform Architecture
reviewer: Tech Lead
generated: 2026-07-26
last_reviewed: 2026-07-26
related:
  - "[[00-Shared-Foundations]]"
  - "[[Decision_Register]]"
  - "[[Event_Catalog]]"
  - "[[Saga_Catalog]]"
tags:
  - handover-package
  - delivery
---

# Handover Packages — Delivery Index

## Required reading for every module

An implementation brief consists of:

1. [[00-Shared-Foundations]]
2. The selected `BC-NN` handover package
3. [[Event_Catalog]]
4. [[Saga_Catalog]] when the module participates in a listed process
5. [[Decision_Register]]

The target stack is approved in the shared foundations. Exact dependency versions are pinned by the implementation repository.

## Recommended implementation sequence

| Wave | Package | Primary prerequisite | Exit signal |
|---|---|---|---|
| 0 | Shared kernel, host composition, migrations, outbox/inbox, event envelope | None | Transaction, retry, dead-letter, and idempotency tests pass |
| 1 | BC-11 Administrators Configuration | Wave 0 | Canonical taxonomy APIs/events available |
| 2 | BC-1 IAM and UAM | Wave 0 | Authentication, provisioning, lifecycle events, OTP contract available |
| 3 | BC-2 Employer Profile and BC-3 JobSeeker Profile | BC-1, BC-11 | Both registration/profile paths complete |
| 4 | BC-4 Job Postings | BC-2, BC-11 | Verified employers can publish and postings expire correctly |
| 5 | BC-5 Job Application | BC-3, BC-4 | Idempotent submission and status workflow complete |
| 6 | BC-8 External Job Synchronization | BC-4, BC-11 | Partner ingest and government verification flows complete |
| 7 | BC-7 Recommendation Engine | BC-3, BC-4, BC-5, BC-11 | Match computation and privacy-filtered recommendations complete |
| 8 | BC-6 Search and Discovery | BC-4, BC-7, BC-11 | Event-fed index, search, and saved-search evaluation complete |
| 9 | BC-9 Notification | BC-1 contracts plus producer events | Preferences, OTP delivery, channel retries, and digests complete |
| 10 | BC-10 Reporting | Stable event contracts from all producers | Idempotent projections, retention, reports, metrics, and alerts complete |
| 11 | BC-12 Content Management | BC-1 | Publishing, help content, personalization, and scheduling complete |

Packages in the same wave may be developed in parallel after their public contracts are frozen.

## Change-control checklist

- Update document metadata and increment `document_version`.
- Update the Event Catalog for any public event change.
- Update the Saga Catalog for workflow ownership, timeout, or compensation changes.
- Record a decision when resolving or introducing an architectural choice.
- Add or update acceptance-criteria tests.
- Verify all wiki links and event names.
- Ensure no restricted payload or secret enters events or logs.

