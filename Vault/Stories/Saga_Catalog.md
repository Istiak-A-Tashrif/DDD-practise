---
title: "Saga and Process Manager Catalog"
type: strategic-design
document_version: 1.0.0
status: approved-for-implementation
owner: Platform Architecture
reviewer: Tech Lead
generated: 2026-07-26
last_reviewed: 2026-07-26
related:
  - "[[BC_Mapping]]"
  - "[[Context_Map]]"
  - "[[Event_Catalog]]"
  - "[[00-Shared-Foundations]]"
tags:
  - strategic-design
  - sagas
  - process-managers
---

# Saga and Process Manager Catalog

This catalog owns cross-context workflows that require correlation, timeout handling, observable progress, or compensation. Simple one-event local reactions remain choreography and do not create saga state.

## Shared process-manager contract

Every orchestrated saga persists:

```
SagaState {
  SagaId: uuid,
  SagaType: string,
  CorrelationId: uuid,
  TriggerEventId: uuid,
  Status: Pending | Running | Waiting | Completed | Compensating | Failed | TimedOut,
  CurrentStep: string,
  AttemptCount: int,
  DeadlineOnUtc: datetime?,
  State: json,
  LastErrorCode: string?,
  CreatedOnUtc: datetime,
  UpdatedOnUtc: datetime,
  Version: int
}
```

- `CorrelationId` is stable for the full workflow. Commands emitted by the saga use it and set `CausationId` to the event or command that caused them.
- Every incoming event is inbox-deduplicated. Saga state, resulting commands/outbox rows, and the inbox row commit atomically.
- Steps use exponential retry with jitter for transient failures. Business rejection is not retried unless the definition says otherwise.
- Timeout scanning uses persisted `DeadlineOnUtc`, never an in-memory timer.
- Operators may inspect, retry, or terminate a failed saga. Manual actions require a reason and immutable audit entry.
- No saga performs a distributed transaction. Compensation restores a valid business state; it does not pretend the earlier fact never occurred.

## 1. EmployerVerificationSaga

**Owner:** BC-2 Employer Profile Management  
**Correlation key:** `EmployerProfileId` + verification attempt number  
**Trigger:** `EmployerVerificationRequested`

| Step | Action / expected event | Timeout and failure handling |
|---|---|---|
| Request registry verification | BC-8 consumes the trigger and performs the consented lookup | Retry transient registry failures 3 times; 30-minute deadline |
| Automatic pass | `EmployerVerifiedByGovernment` → BC-2 records `EmployerVerified` | Complete after `EmployerVerified` is committed |
| Automatic inconclusive/fail | BC-2 records `EmployerManualVerificationRequired` | Wait up to 10 business days for an administrator decision |
| Manual approval | BC-2 records `EmployerVerified` | Complete |
| Manual rejection | BC-2 records `EmployerVerificationFailed` | Complete as business-rejected, not technical failure |

**Compensation:** None for a truthful verification result. If the registry is unavailable, retain `PendingManualVerification`; never mark the employer verified optimistically.

## 2. ApplicationSubmissionSaga

**Owner:** BC-5 Job Application  
**Correlation key:** `ApplicationId`  
**Trigger:** `ApplicationSubmitted`

The application commit is the business success point. Dashboard projections, recommendation feedback, notifications, and reporting are downstream reactions.

| Step | Action / expected event | Timeout and failure handling |
|---|---|---|
| Record submission | BC-5 commits application + trigger event | Idempotency key and unique active-application constraint prevent duplicates |
| Update employer/seeker projections | BC-2 and BC-3 consume the event | Retry independently; projection failure does not withdraw the application |
| Notify actors | BC-9 creates seeker confirmation and employer alert | Delivery retries/dead-letter follow notification policy |
| Record analytics / preference signal | BC-10 and BC-7 consume the event | Retry independently |

**Completion:** All required consumers have acknowledged processing, or 24 hours have elapsed with failures surfaced to operations.  
**Compensation:** None. A successfully submitted application remains submitted even if a notification fails.

## 3. AccountDeactivationCascade

**Owner:** BC-1 IAM and UAM  
**Correlation key:** `UserId` + account lifecycle version  
**Trigger:** `AccountDeactivated`

| Role | Required reactions |
|---|---|
| Job seeker | BC-3 hides the profile; BC-5 withdraws non-terminal applications; BC-7 suppresses recommendations |
| Employer | BC-2 disables the profile; BC-4 closes active/paused postings; BC-5 expires affected non-terminal applications |
| Any user | BC-9 suppresses non-critical notifications; BC-10 records the activity |

**Deadline:** 15 minutes for access-sensitive hiding/closure; 24 hours for analytics/notification projections.  
**Retry:** Each reaction is idempotent and retried independently.  
**Compensation:** Reactivation emits `UserAccountReinstated`; contexts restore only state that their own rules allow. Closed postings and withdrawn applications are not silently reopened.

## 4. ResumeIntakeSaga

**Owner:** BC-3 JobSeeker Profile  
**Correlation key:** `ResumeId`  
**Trigger:** `ResumeUploaded`

1. Malware scan. Failure quarantines the file and records `ResumeScanFailed`.
2. Parse/extract. Retry transient parser failures 3 times; then record `ResumeParseFailed`.
3. User review/confirmation. Timeout after 30 days leaves the parsed draft unconfirmed.
4. Publish `ResumeParsed` after confirmation.
5. BC-7 refreshes embeddings and recommendations asynchronously.

**Compensation:** Supersede partial parse output; never activate an unscanned or unconfirmed resume.

## 5. SavedSearchAlertSaga

**Owner:** BC-6 Search and Discovery  
**Correlation key:** `SavedSearchId` + evaluation window  
**Trigger:** `JobPostingPublished` or `JobPostingUpdated`

BC-6 evaluates active saved searches and emits `SavedSearchMatchFound`. BC-9 deduplicates `(SavedSearchId, PostingId)`, applies recipient preferences, and schedules immediate or digest delivery.

**Deadline:** Evaluation within 5 minutes; notification scheduling within 15 minutes.  
**Compensation:** If a posting becomes undiscoverable before send, BC-9 removes it from an unsent digest. A message already sent is not recalled.

## 6. PartnerJobIngestSaga

**Owner:** BC-8 External Job Synchronization  
**Correlation key:** `PartnerId` + `ExternalRef` + source version  
**Trigger:** Accepted partner push/pull record

1. Authenticate, rate-limit, deduplicate, and transform through the ACL.
2. Quarantine business-invalid records for human reconciliation; retry transient transport failures 3 times.
3. Publish `ExternalJobIngested`, `ExternalJobUpdated`, or `ExternalJobRetracted`.
4. BC-4 mirrors the normalized posting and emits its canonical posting event.
5. BC-6/BC-7 index and score from BC-4's event.

**Compensation:** A rejected BC-4 mirror marks the sync record `Quarantined`; it does not delete the source audit record. Retraction closes the mirror rather than erasing its history.

## 7. ModerationActionSaga

**Owner:** The context whose aggregate is moderated (BC-1 for accounts, BC-4 for postings)  
**Correlation key:** moderated aggregate id + moderation action id  
**Trigger:** Approved administrator moderation command

The owner commits the moderation state and audit entry, then publishes the canonical suspension/closure event. Consumers hide dependent views and notify affected users.

**Deadline:** Access restriction is immediate in the owning context and within 5 minutes in projections.  
**Compensation:** A reinstatement is a new audited action and event. It never deletes the original moderation record.

## Operational acceptance criteria

- Duplicate trigger delivery creates one saga instance.
- An out-of-order event cannot move a terminal saga backward.
- Every waiting state has a persisted deadline or a documented reason for no timeout.
- Transient and business failures are distinguishable in state and metrics.
- Commands and events preserve correlation and causation identifiers.
- Failed/dead-lettered workflows are visible to operations and replayable without duplicate business effects.

