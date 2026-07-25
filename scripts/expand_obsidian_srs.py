from pathlib import Path
import re


ROOT = Path(__file__).resolve().parents[1]
SRS = ROOT / "Vault" / "Developer_Hiring_Platform_MVP_SRS"

FEATURES = {
    "4.1": {
        "actors": "Guest developer, registered developer, employer, identity provider",
        "entities": "User, Identity, VerifiedEmail, AuthenticationMethod, Session, GuestSubmissionLink",
        "apis": [
            "POST /api/v1/auth/developers/register",
            "POST /api/v1/auth/employers/register",
            "POST /api/v1/auth/email/verify",
            "POST /api/v1/auth/magic-link",
            "POST /api/v1/auth/password/reset",
            "POST /api/v1/auth/logout",
        ],
        "flow": [
            "The visitor selects a supported registration or sign-in method.",
            "The system validates the identity-provider response or submitted credentials.",
            "For email-based registration, the system sends and verifies an expiring ownership challenge.",
            "The system creates or resolves one user identity and issues a revocable session.",
            "After email verification, eligible guest submissions using the normalized email are linked idempotently.",
        ],
        "validation": [
            "Normalize email addresses for comparison without altering the address used for delivery.",
            "Require one-time, expiring verification and recovery tokens.",
            "Prevent an external identity from being attached to multiple users.",
            "Apply rate limits to registration, sign-in, verification, and recovery operations.",
        ],
        "edges": [
            "A verified email already belongs to another account: stop automatic linking and start account-recovery guidance.",
            "The same linking job runs twice: preserve one relationship per submission.",
            "An OAuth provider is unavailable: retain email registration and sign-in alternatives.",
            "A revoked or expired session accesses a private resource: return an authentication error without exposing data.",
        ],
    },
    "4.2": {
        "actors": "Employer owner, recruiter, interviewer, platform administrator",
        "entities": "Company, CompanyMember, CompanyInvitation, CompanyVerificationRequest",
        "apis": [
            "POST /api/v1/companies",
            "GET|PATCH /api/v1/companies/{companyId}",
            "POST /api/v1/companies/{companyId}/members/invitations",
            "PATCH /api/v1/companies/{companyId}/members/{memberId}",
            "POST /api/v1/companies/{companyId}/verification-requests",
        ],
        "flow": [
            "An authenticated employer creates a company workspace and becomes its owner.",
            "The owner completes public company information and invites team members.",
            "Invitees accept membership and receive the assigned workspace role.",
            "The company may submit evidence for administrator verification.",
            "Published company information and active opportunities appear on the public page.",
        ],
        "validation": [
            "Require a non-empty company name and a valid website URL when supplied.",
            "Enforce workspace membership and role checks for every private company resource.",
            "Do not allow removal of the last active owner until ownership is transferred.",
            "Treat invitation tokens as single-use and expiring.",
        ],
        "edges": [
            "An invitation is accepted by a different email: reject it and preserve the invitation.",
            "A suspended member has an active session: deny subsequent workspace requests.",
            "Verification is rejected: keep the company usable but unverified and record the reason.",
            "A company has no published opportunities: show its public profile with an empty-state message.",
        ],
    },
    "4.3": {
        "actors": "Employer owner, recruiter, public visitor",
        "entities": "Job, JobSkill, JobAttachment, JobPublication",
        "apis": [
            "POST /api/v1/companies/{companyId}/jobs",
            "GET|PATCH /api/v1/jobs/{jobId}",
            "POST /api/v1/jobs/{jobId}/publish",
            "POST /api/v1/jobs/{jobId}/pause",
            "POST /api/v1/jobs/{jobId}/close",
            "GET /api/v1/jobs",
        ],
        "flow": [
            "An authorized employer creates a job draft.",
            "The system saves required and optional job information without publishing incomplete content.",
            "The employer previews the public listing and resolves validation errors.",
            "Publishing makes the job discoverable and enables applications.",
            "Pausing or closing changes discoverability and submission eligibility while preserving records.",
        ],
        "validation": [
            "Require every field listed by FR-JOB-002 before publication.",
            "Require the application deadline to be valid at the moment of publication.",
            "Validate salary bounds and currency when a salary range is supplied.",
            "Reject unsupported or unsafe attachments.",
        ],
        "edges": [
            "The deadline passes while the detail page is open: recheck eligibility at submission time.",
            "A draft is edited concurrently: detect a stale update and avoid silent overwrites.",
            "A closed job is reopened: retain its pipeline and prior candidates.",
            "A job loses a referenced skill taxonomy value: retain the displayed historical label.",
        ],
    },
    "4.4": {
        "actors": "Guest developer, registered developer, employer",
        "entities": "Application, ApplicantIdentity, CVFile, ApplicationLink",
        "apis": [
            "POST /api/v1/jobs/{jobId}/applications",
            "GET /api/v1/application-links/{token}",
            "POST /api/v1/applications/{applicationId}/withdraw",
        ],
        "flow": [
            "The developer opens a published job and starts the application without authentication.",
            "The system collects the minimal application fields and validates the CV.",
            "Submission atomically creates the application in the initial pipeline stage.",
            "The system displays confirmation and queues an individual confirmation email.",
            "The email offers secure tracking and optional account creation.",
        ],
        "validation": [
            "Require name, valid email, phone number, and an accepted CV file.",
            "Recheck job state and deadline inside the submission transaction.",
            "Compare normalized email plus job identity for duplicate prevention.",
            "Store private files behind authorization or time-limited access.",
        ],
        "edges": [
            "An email retry follows a successful application: do not create another application.",
            "The uploaded CV passes type checks but fails security scanning: reject or quarantine it.",
            "A duplicate is found: show tracking or sign-in guidance without exposing private details.",
            "The job closes during upload: reject final submission and safely discard the pending upload.",
        ],
    },
    "4.5": {
        "actors": "Employer owner, recruiter, candidate",
        "entities": "Pipeline, PipelineStage, CandidateStage, StageTransition, CandidateVisibleStatus",
        "apis": [
            "GET|PATCH /api/v1/opportunities/{opportunityId}/pipeline",
            "POST /api/v1/opportunities/{opportunityId}/stages",
            "PATCH|DELETE /api/v1/stages/{stageId}",
            "POST /api/v1/candidates/stage-transitions",
            "POST /api/v1/candidates/bulk-stage-transitions",
        ],
        "flow": [
            "A new job receives the defined default stages in a stable order.",
            "An authorized employer adds or configures Standard, Assessment, or Interview stages.",
            "The employer maps internal stages to candidate-visible labels or hides them.",
            "Moving candidates validates the destination and executes stage-specific behavior.",
            "Every transition records actor, source, destination, timestamp, and resulting outcome.",
        ],
        "validation": [
            "Keep stage ordering unique within one pipeline.",
            "Block deletion of a stage containing active candidates.",
            "Require Assessment and Interview configuration before those stages become usable.",
            "Represent terminal outcomes independently from editable display labels.",
        ],
        "edges": [
            "A bulk transition partially fails: return per-candidate outcomes.",
            "Two users move one candidate concurrently: serialize transitions or reject the stale request.",
            "An automatic email fails after a valid move: retain the move and expose retryable delivery failure.",
            "A visible label changes: preserve historical transition facts while showing the current configured label.",
        ],
    },
    "4.6": {
        "actors": "Employer owner, recruiter, interviewer, candidate",
        "entities": "Candidate, Application, CandidateTag, CandidateNote, CandidateStar, CandidateHistory",
        "apis": [
            "GET /api/v1/opportunities/{opportunityId}/candidates",
            "GET /api/v1/candidates/{candidateId}",
            "POST /api/v1/candidates/{candidateId}/notes",
            "PUT /api/v1/candidates/{candidateId}/tags",
            "POST /api/v1/candidates/bulk-actions",
        ],
        "flow": [
            "The employer opens a pipeline or filtered candidate list.",
            "The system returns only candidates authorized for that workspace and opportunity.",
            "The employer reviews submitted material, history, notes, assessments, and interviews.",
            "Individual or bulk actions execute with an auditable result.",
            "The candidate receives only explicitly visible status information.",
        ],
        "validation": [
            "Never include internal notes in candidate-facing responses.",
            "Scope search and filters to the current authorized company.",
            "Require confirmation for destructive bulk rejection or archival actions.",
            "Treat withdrawal and terminal outcomes as explicit state transitions.",
        ],
        "edges": [
            "A candidate withdraws during an employer bulk action: report that item as ineligible.",
            "A removed team member authored a note: retain the note and immutable author reference.",
            "A filter returns more records than one page: preserve filtering and stable pagination.",
            "Candidate-facing and internal labels differ: use the correct projection for each audience.",
        ],
    },
    "4.7": {
        "actors": "Employer owner, recruiter, candidate",
        "entities": "Assessment, AssessmentRequirement, AssessmentInvitation, AssessmentSubmission, AssessmentFile",
        "apis": [
            "POST /api/v1/stages/{stageId}/assessment",
            "POST /api/v1/assessments/{assessmentId}/send",
            "GET /api/v1/assessment-links/{token}",
            "POST /api/v1/assessment-links/{token}/submissions",
            "PATCH /api/v1/assessment-invitations/{invitationId}/deadline",
            "PATCH /api/v1/assessment-submissions/{submissionId}/review",
        ],
        "flow": [
            "The employer configures an Assessment stage with a PDF, instructions, requirements, and deadline rule.",
            "Automatic stage entry or an explicit bulk action creates individualized invitations.",
            "The candidate opens an unguessable secure link without needing an account.",
            "The system validates all configured required submission fields and stores the submission once.",
            "Candidate and employer projections receive their respective submitted/received statuses for review.",
        ],
        "validation": [
            "Require a valid PDF and at least one clearly described submission path.",
            "Resolve deadlines consistently and display the applicable time zone.",
            "Make secure invitation tokens expiring, revocable, and bound to one invitation.",
            "Block overwrite after submission unless an employer has explicitly enabled resubmission.",
        ],
        "edges": [
            "The link expires: show an employer-contact path without exposing assessment data.",
            "The deadline is extended after expiry: reactivate only the intended invitation.",
            "A file upload succeeds but the submission transaction fails: retain a recoverable draft or clean the orphan safely.",
            "Bulk sending partially fails: retain successful invitations and identify failed recipients for retry.",
        ],
    },
    "4.8": {
        "actors": "Employer owner, recruiter, interviewer, candidate, Google Calendar",
        "entities": "InterviewConfiguration, InterviewSlot, Interview, InterviewerAssignment, CalendarEvent",
        "apis": [
            "POST /api/v1/stages/{stageId}/interview-configuration",
            "POST /api/v1/interviews/slots/generate",
            "POST /api/v1/interviews/bulk-schedule",
            "POST /api/v1/scheduling-links/{token}/reserve",
            "POST /api/v1/interview-links/{token}/confirm",
            "POST /api/v1/interview-links/{token}/reschedule-requests",
        ],
        "flow": [
            "The employer configures type, duration, time zone, interviewers, scheduling mode, and meeting method.",
            "The system generates valid slots from the scheduling window, interval, duration, and buffer.",
            "Candidates are assigned automatically, manually, or through secure self-selection.",
            "A slot is reserved atomically before invitations or external calendar creation completes.",
            "The system sends individual invitations and supports confirmation, rescheduling, completion, cancellation, and no-show outcomes.",
        ],
        "validation": [
            "Store instants in UTC while retaining the scheduling time-zone identifier.",
            "Prevent overlap for candidates and assigned interviewers.",
            "Require an address for on-site interviews and a phone path for phone interviews.",
            "Use unique generated meeting links by default; require explicit selection for a shared link.",
        ],
        "edges": [
            "Two candidates select the same slot: commit only one reservation.",
            "Google creation fails: retain an unsent schedule draft and allow retry or manual URL entry.",
            "Daylight-saving changes affect a window: calculate slots using the named time zone.",
            "Cancellation or rescheduling fails externally: preserve internal state, flag reconciliation, and retry safely.",
        ],
    },
    "4.9": {
        "actors": "Employer, developer, email provider",
        "entities": "Message, MessageTemplate, Notification, DeliveryAttempt",
        "apis": [
            "POST /api/v1/messages/send",
            "POST /api/v1/messages/bulk-send",
            "GET /api/v1/candidates/{candidateId}/messages",
            "GET|PATCH /api/v1/notifications",
        ],
        "flow": [
            "A domain event or employer action requests a transactional message.",
            "The system renders permitted template variables for one recipient.",
            "Each recipient receives a separate queued delivery.",
            "Provider results update queued, sent, or failed delivery state.",
            "Relevant history appears in employer and registered-developer views.",
        ],
        "validation": [
            "Do not expose recipient lists through To, CC, message body, or metadata.",
            "Escape user-controlled template values and validate action URLs.",
            "Keep transactional and marketing communication logically separate.",
            "Make retries idempotent at the message-recipient level.",
        ],
        "edges": [
            "One recipient fails in a bulk send: report the individual failure without rolling back successful messages.",
            "A template variable is unavailable: use an approved fallback or block preview with a clear error.",
            "The provider accepts but later bounces: update delivery history asynchronously.",
            "A secure action link expires before email delivery: regenerate only through an authorized workflow.",
        ],
    },
    "4.10": {
        "actors": "Registered developer",
        "entities": "DeveloperDashboardProjection, SavedOpportunity, ApplicationTimeline",
        "apis": [
            "GET /api/v1/developer/dashboard",
            "GET /api/v1/developer/applications",
            "GET /api/v1/developer/proposals",
            "GET /api/v1/developer/assessments",
            "GET /api/v1/developer/interviews",
            "PUT|DELETE /api/v1/developer/saved-opportunities/{opportunityId}",
        ],
        "flow": [
            "The authenticated developer opens the workspace.",
            "The system aggregates submissions linked to verified account emails.",
            "Lists show current visible status, deadlines, scheduled actions, and last visible update.",
            "Detail views expose only candidate-relevant history and files.",
            "The developer may save opportunities or take permitted assessment, interview, and withdrawal actions.",
        ],
        "validation": [
            "Require verified ownership before linking guest records.",
            "Never expose hidden employer stages, notes, tags, or other candidates.",
            "Calculate next actions from active, authorized domain records.",
            "Keep saving an opportunity idempotent.",
        ],
        "edges": [
            "An employer hides a formerly visible stage: keep the underlying audit record private.",
            "An opportunity is removed after being saved: show an unavailable state and permit removal.",
            "A guest record uses an unverified secondary email: do not link automatically.",
            "A deadline and interview occur in different time zones: display each explicitly.",
        ],
    },
    "4.11": {
        "actors": "Registered developer, employer, public visitor",
        "entities": "DeveloperProfile, Portfolio, PortfolioProject, PortfolioVisibility, SavedDeveloper",
        "apis": [
            "GET|PATCH /api/v1/developer/profile",
            "GET|PUT /api/v1/developer/portfolio",
            "POST /api/v1/developer/portfolio/projects",
            "PUT /api/v1/developer/portfolio/visibility",
            "GET /api/v1/developers",
            "POST /api/v1/developers/{developerId}/invitations",
        ],
        "flow": [
            "A registered developer maintains a private professional profile.",
            "The developer optionally creates portfolio content and projects.",
            "The developer explicitly selects Private, Applications Only, or Public Directory visibility.",
            "Only opted-in public profiles enter directory search.",
            "Employers may save or invite a public developer without receiving private contact data.",
        ],
        "validation": [
            "Default profile and directory visibility to non-public.",
            "Validate public links and sanitize portfolio text.",
            "Exclude email and phone from public projections by default.",
            "Remove an unpublished portfolio from discovery promptly and invalidate cached public responses.",
        ],
        "edges": [
            "A public profile is made private while indexed: remove it from search and cached results.",
            "An employer opens a stale saved profile: show unavailable without leaking prior private fields.",
            "A portfolio project uses a private repository: allow the URL only when the developer intentionally supplies it.",
            "An invitation targets a developer who opted out: stop delivery and report unavailability.",
        ],
    },
    "4.12": {
        "actors": "Employer owner, recruiter, developer, public visitor",
        "entities": "Project, ProjectSkill, ProjectAttachment, DeveloperInvitation",
        "apis": [
            "POST /api/v1/companies/{companyId}/projects",
            "GET|PATCH /api/v1/projects/{projectId}",
            "POST /api/v1/projects/{projectId}/publish",
            "POST /api/v1/projects/{projectId}/invitations",
            "POST /api/v1/projects/{projectId}/close",
        ],
        "flow": [
            "An authorized employer creates a project draft and chooses project, budget, and proposal modes.",
            "The system validates the required description, skills, budget type, and duration.",
            "Publishing exposes the project according to its proposal mode.",
            "Public-directory developers may be invited where permitted.",
            "Closing or cancellation stops new submissions while preserving proposals.",
        ],
        "validation": [
            "Require the fields defined by FR-PROJ-003 before publication.",
            "Validate budget range ordering and currency when values are supplied.",
            "Enforce invitation eligibility for Invite Only mode.",
            "Do not model Open Bidding as a live auction or expose competitive bids unless explicitly required later.",
        ],
        "edges": [
            "An invited developer becomes private: preserve the invitation but do not expose directory data.",
            "A project changes proposal mode after receiving proposals: require confirmation and preserve prior submissions.",
            "A closed project is reopened: retain its prior proposal history and pipeline.",
            "A project is cancelled during proposal entry: reject the final submission with clear guidance.",
        ],
    },
    "4.13": {
        "actors": "Guest developer, registered developer, employer",
        "entities": "Proposal, ProposalAttachment, ProposalPipeline, Engagement",
        "apis": [
            "POST /api/v1/projects/{projectId}/proposals",
            "GET /api/v1/proposal-links/{token}",
            "POST /api/v1/proposals/{proposalId}/select",
            "PATCH /api/v1/engagements/{engagementId}",
        ],
        "flow": [
            "A developer submits the required solution, price, and timeline without mandatory registration.",
            "The system creates the proposal in Proposal Received and sends confirmation plus tracking guidance.",
            "The employer manages the proposal through its configurable pipeline.",
            "Selecting a proposal records the developer and agreed terms.",
            "The employer records In Progress, Completed, or Cancelled without processing money.",
        ],
        "validation": [
            "Require a non-negative proposed price with explicit currency and a meaningful timeline.",
            "Prevent duplicate active proposals according to the project policy.",
            "Authorize selection and engagement updates to the project company.",
            "Keep payment, escrow, invoicing, and dispute state outside this MVP model.",
        ],
        "edges": [
            "Two proposals are selected concurrently when only one is permitted: commit one selection.",
            "A selected proposal is later withdrawn: require an explicit employer outcome and preserve history.",
            "The project is cancelled with active proposals: retain records and optionally notify developers.",
            "A guest later verifies the same email: link the proposal idempotently.",
        ],
    },
    "4.14": {
        "actors": "Platform administrator, reporting user",
        "entities": "UserModeration, CompanyVerification, ContentReport, TaxonomyItem, AuditRecord",
        "apis": [
            "GET|PATCH /api/v1/admin/users/{userId}",
            "GET|PATCH /api/v1/admin/companies/{companyId}/verification",
            "GET|PATCH /api/v1/admin/reports/{reportId}",
            "GET|POST|PATCH /api/v1/admin/taxonomies/{type}",
            "GET /api/v1/admin/audit-records",
        ],
        "flow": [
            "An administrator searches or opens a moderated entity.",
            "The system displays relevant evidence and audit history under elevated authorization.",
            "The administrator records a verification, suspension, hiding, closing, or removal decision.",
            "The system applies the decision and records actor, reason, target, and timestamp.",
            "Affected public and private projections reflect the decision without deleting required history.",
        ],
        "validation": [
            "Require an administrator permission check and a reason for material moderation actions.",
            "Prevent taxonomy deletion while actively referenced; support retirement instead.",
            "Keep audit records append-only to ordinary users.",
            "Do not expose unnecessary private candidate information during content moderation.",
        ],
        "edges": [
            "An administrator suspends their own only admin account: block the action.",
            "A hidden opportunity has active candidates: preserve their records and employer access as policy permits.",
            "A verification decision is reversed: record a new audit event rather than rewriting history.",
            "A reported object was already removed: resolve the report without restoring content.",
        ],
    },
}

FEATURE_CONTEXTS = {
    "4.1": ("BC-01", "Identity and Access", "generic"),
    "4.2": ("BC-02", "Company Management", "supporting"),
    "4.3": ("BC-04", "Opportunity Publishing", "supporting"),
    "4.4": ("BC-05", "Hiring Pipeline", "core"),
    "4.5": ("BC-05", "Hiring Pipeline", "core"),
    "4.6": ("BC-05", "Hiring Pipeline", "core"),
    "4.7": ("BC-06", "Assessment Management", "core"),
    "4.8": ("BC-07", "Interview Scheduling", "core"),
    "4.9": ("BC-08", "Communication", "generic"),
    "4.10": ("BC-05", "Hiring Pipeline", "core"),
    "4.11": ("BC-03", "Developer Profile", "supporting"),
    "4.12": ("BC-04", "Opportunity Publishing", "supporting"),
    "4.13": ("BC-10", "Project Engagement", "supporting"),
    "4.14": ("BC-02", "Company Management", "supporting"),
}


def parse_frontmatter_and_body(text: str):
    match = re.match(r"---\n.*?\n---\n\n", text, re.DOTALL)
    return (match.group(0), text[match.end():]) if match else ("", text)


def reqs_from(body: str):
    pattern = re.compile(
        r"### ((?:FR|NFR|BR|ERR)-[A-Z]+-\d{3}|BR-\d{3}|ERR-\d{3}) — (.+?)\n"
        r"\*\*Priority:\*\* (Must|Should|Could)\n\n"
        r"(.*?)(?=\n### |\n## |\Z)",
        re.DOTALL,
    )
    return [
        (m.group(1), m.group(2).strip(), m.group(3), " ".join(m.group(4).split()))
        for m in pattern.finditer(body)
    ]


def slug(title: str) -> str:
    return re.sub(r"[^A-Za-z0-9]+", "_", title).strip("_")


def acceptance(requirements):
    rows = []
    for rid, title, priority, statement in requirements:
        rows.append(
            f"**AC-{rid}:** Given an authorized actor and valid prerequisite state, "
            f"when the actor requests **{title.lower()}**, then {statement[0].lower() + statement[1:]} "
            f"The result is persisted once, returned clearly to the actor, and recorded in the audit trail "
            f"when the action changes sensitive or workflow state. **Priority: {priority}.**"
        )
    return "\n\n".join(rows)


def detailed_note(section_id: str, title: str, content: str, config: dict) -> str:
    bc_id, bc_name, subdomain = FEATURE_CONTEXTS[section_id]
    requirements = reqs_from(content)
    req_table = "\n".join(
        f"| `{rid}` | {priority} | {title_text} | {statement} |"
        for rid, title_text, priority, statement in requirements
    )
    entities = "\n".join(f"- `{x.strip()}`" for x in config["entities"].split(","))
    apis = "\n".join(f"- `{x}`" for x in config["apis"])
    flow = "\n".join(f"{i}. {x}" for i, x in enumerate(config["flow"], 1))
    validations = "\n".join(f"- {x}" for x in config["validation"])
    edges = "\n".join(f"- {x}" for x in config["edges"])
    tests = "\n".join(
        [
            "1. Complete the happy path and verify the expected state, history, and user-facing confirmation.",
            "2. Submit missing or malformed required data and verify field-level corrective guidance.",
            "3. Repeat the same write request and verify idempotent behavior where duplicate processing would be harmful.",
            "4. Attempt the operation as an unauthorized user and verify denial without data leakage.",
            "5. Simulate a downstream email, storage, or integration failure and verify domain data remains consistent.",
            "6. Execute two conflicting requests concurrently and verify that only a valid final state is committed.",
        ]
    )
    requirement_ids = ", ".join(f"`{r[0]}`" for r in requirements)
    return f"""---
section_id: "{section_id}"
title: "{title}"
requirement_type: FR
document: Developer Hiring and Project Marketplace MVP SRS
version: "1.0"
status: proposed-detailed-baseline
bounded_contexts: ["{bc_id}"]
subdomain: {subdomain}
source: Developer_Hiring_Platform_MVP_SRS.pdf
tags:
  - requirement/functional
  - ddd/{bc_id.lower()}
  - srs/developer-hiring-platform
  - mvp
---

# {section_id} {title}

> [!important] Specification status
> The requirement statements below come from the approved PDF baseline. Acceptance criteria, API paths, data objects, validations, and test scenarios are a **proposed implementation baseline** added for design and QA detail; they require stakeholder approval where they introduce a new constraint.

## Purpose

This feature group defines **{title.lower()}** for the Developer Hiring and Project Marketplace MVP. It must preserve the platform principles of guest-first participation, minimal data collection, explicit visibility, role-scoped access, and auditable workflow changes.

## Actors

{config["actors"]}.

## Preconditions

- The target resource exists and is in a state that permits the requested action.
- The actor is authenticated when the source requirement requires an account.
- Company-scoped actions require active membership and the appropriate workspace role.
- Secure guest actions require a valid, unexpired, purpose-bound token.

## Source Functional Requirements

| ID | Priority | Capability | Requirement |
|---|---|---|---|
{req_table}

## Derived Acceptance Criteria

{acceptance(requirements)}

## Main Workflow

{flow}

## Logical Data Objects

{entities}

Common fields for mutable records should include `id`, lifecycle `status`, `created_at`, `updated_at`, and an immutable owner or tenant reference. Sensitive changes should also produce an audit record containing the actor, action, target, timestamp, and relevant non-secret metadata.

## Illustrative API Surface

{apis}

API paths are illustrative REST contracts. Private endpoints require authenticated, tenant-scoped authorization. Write endpoints that create submissions, reservations, messages, or external events should accept an idempotency key.

## Validation and Authorization Rules

{validations}

- Reject unknown enum values and references to resources outside the actor's company or account scope.
- Sanitize user-provided text and validate uploaded files and URLs before use.
- Return field-level validation errors without exposing whether unrelated private resources exist.

## State, Audit, and Notifications

- Persist the domain state change before dispatching asynchronous email or integration work.
- Record sensitive or workflow-changing operations in the audit log.
- Use an outbox or equivalent retry-safe mechanism for messages and external integration jobs.
- Show candidate-facing information only when explicitly permitted by the configured visibility rules.
- Record partial bulk-operation outcomes at the individual item level.

## Edge Cases and Error Handling

{edges}

- A stale update targets a changed record: reject it with a conflict response or apply an explicit merge policy.
- An asynchronous job is retried: do not duplicate the domain action or recipient delivery.

## Test Scenarios

{tests}

## Traceability

- Source requirements: {requirement_ids}
- Business rules: [[05_Business_Rules]]
- Data requirements: [[07_Data_Requirements]]
- Non-functional requirements: [[08_Non-Functional_Requirements]]
- Error catalogue: [[09_Error_Handling_and_Edge_Cases]]
- Acceptance baseline: [[12_Acceptance_Criteria]]
- Parent section: [[04_Functional_Requirements]]
- Owning bounded context: [[DDD/{bc_id}_{slug(bc_name)}|{bc_id} {bc_name}]]
- Strategic design: [[DDD/01_Strategic_Design_and_Bounded_Contexts]]
- Context map: [[DDD/02_Context_Map]]
- Domain events: [[DDD/04_Domain_Event_Catalog]]
"""


def split_functional_sections():
    source_path = SRS / "04_Functional_Requirements.md"
    _, body = parse_frontmatter_and_body(source_path.read_text(encoding="utf-8"))
    matches = list(re.finditer(r"(?m)^## (4\.\d+) (.+)$", body))
    links = []
    for index, match in enumerate(matches):
        sid, title = match.group(1), match.group(2).strip()
        end = matches[index + 1].start() if index + 1 < len(matches) else len(body)
        content = body[match.end():end].strip()
        config = FEATURES[sid]
        filename = f"{sid.replace('.', '_')}_{slug(title)}.md"
        (SRS / filename).write_text(
            detailed_note(sid, title, content, config), encoding="utf-8"
        )
        links.append(f"- [[{Path(filename).stem}|{sid} {title}]]")

    original = source_path.read_text(encoding="utf-8")
    marker = "\n## Detailed Feature Notes\n"
    if marker in original:
        original = original[: original.index(marker)].rstrip() + "\n"
    original += marker + "\n" + "\n".join(links) + "\n"
    source_path.write_text(original, encoding="utf-8")


def split_other_sections():
    for path in sorted(SRS.glob("[0-9][0-9]_*.md")):
        if path.name in {"00_SRS_Index.md", "04_Functional_Requirements.md"}:
            continue
        frontmatter, body = parse_frontmatter_and_body(path.read_text(encoding="utf-8"))
        matches = list(re.finditer(r"(?m)^## ((?:[1-9]|1[0-3])\.\d+) (.+)$", body))
        if not matches:
            continue
        links = []
        for index, match in enumerate(matches):
            sid, title = match.group(1), match.group(2).strip()
            end = matches[index + 1].start() if index + 1 < len(matches) else len(body)
            content = body[match.end():end].strip()
            filename = f"{sid.replace('.', '_')}_{slug(title)}.md"
            note = f"""---
section_id: "{sid}"
title: "{title}"
document: Developer Hiring and Project Marketplace MVP SRS
version: "1.0"
source: Developer_Hiring_Platform_MVP_SRS.pdf
tags:
  - srs/developer-hiring-platform
  - mvp
---

# {sid} {title}

> [!info] Source baseline
> This note is derived from version 1.0 of `Developer_Hiring_Platform_MVP_SRS.pdf`.

{content}

## Interpretation Guidance

- **Must** statements are mandatory for MVP acceptance.
- Access to non-public data must be restricted to the owning user or an authorized company member.
- State-changing behavior must be validated at execution time and recorded when auditability is required.
- User-visible errors must identify the corrective action without leaking private information.

## Verification

- Confirm every mandatory statement through an automated test, an integration test, or a documented acceptance test.
- Verify responsive behavior for public and developer flows on desktop and mobile viewport sizes.
- Verify authorization using both an unauthenticated request and an authenticated user from another tenant.
- Verify failure handling for any referenced email, file-storage, or Google dependency.

## Related

- [[{path.stem}|Parent section]]
- [[04_Functional_Requirements]]
- [[08_Non-Functional_Requirements]]
- [[12_Acceptance_Criteria]]
"""
            (SRS / filename).write_text(note, encoding="utf-8")
            links.append(f"- [[{Path(filename).stem}|{sid} {title}]]")
        marker = "\n## Detailed Subsection Notes\n"
        original = path.read_text(encoding="utf-8")
        if marker in original:
            original = original[: original.index(marker)].rstrip() + "\n"
        original += marker + "\n" + "\n".join(links) + "\n"
        path.write_text(original, encoding="utf-8")


def update_index():
    path = SRS / "00_SRS_Index.md"
    text = path.read_text(encoding="utf-8")
    block = """## Detailed specification coverage

The Obsidian edition contains:

- Source-faithful top-level notes for all 13 SRS sections.
- Dedicated detailed notes for all 14 functional feature groups.
- Dedicated notes for numbered non-functional, interface, data, reporting, and acceptance subsections.
- Proposed acceptance criteria, workflows, logical data objects, API surfaces, validations, edge cases, and tests.

> [!warning] Baseline distinction
> The PDF remains the approved MVP baseline. Added implementation detail is marked as proposed until reviewed and approved.

"""
    marker = "## Detailed specification coverage\n"
    if marker in text:
        start = text.index(marker)
        next_heading = text.find("\n## ", start + len(marker))
        text = text[:start] + (text[next_heading + 1 :] if next_heading >= 0 else "")
    insert_at = text.index("## Sections")
    text = text[:insert_at] + block + text[insert_at:]
    path.write_text(text, encoding="utf-8")


if __name__ == "__main__":
    split_functional_sections()
    split_other_sections()
    update_index()
