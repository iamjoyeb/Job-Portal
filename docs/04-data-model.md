# 04 · Data Model

| Field | Value |
| --- | --- |
| Status | Draft for review — Phase 0 baseline |
| Version | 0.1.0 |
| Last updated | 2026-12-24 |
| Database | MongoDB with Mongoose |
| Related | [Requirements](02-requirements.md), [Architecture](03-architecture.md), [API Specification](05-api-specification.md) |

## 1. Conventions

- **Collections:** `users`, `seekerprofiles`, `companies`, `jobs`, `applications`, `savedjobs` (Mongoose defaults for the model names below).
- **Keys:** documents use MongoDB `_id`; API responses expose `id` and never `_id`, `__v`, `passwordHash`, or resume `storedName`.
- **JSON casing:** `camelCase` fields, `snake_case` enum values, ISO 8601 UTC timestamps.
- **Timestamps:** every collection has `createdAt` and `updatedAt` via Mongoose timestamps.
- **Normalization:** string inputs are trimmed; email is lowercased; optional empty URL/string fields become `null` or `""` as specified; skill/tag arrays are trimmed and de-duplicated case-insensitively.
- **Types:** "ObjectId" means a MongoDB ObjectId reference; "enum" values are listed in §2; "YYYY-MM" is a validated month string.

## 2. Enumerations

| Enum | Allowed values |
| --- | --- |
| `role` | `job_seeker`, `recruiter`, `admin` |
| `userStatus` | `active`, `suspended` |
| `industry` / `category` | `software_it`, `design`, `marketing`, `sales`, `finance`, `human_resources`, `education`, `healthcare`, `ecommerce`, `manufacturing`, `other` (same value set; label differs for Company industry vs Job category) |
| `companySize` | `1-10`, `11-50`, `51-200`, `201-500`, `500+` |
| `employmentType` | `full_time`, `part_time`, `internship`, `contract`, `freelance` |
| `workMode` | `on_site`, `remote`, `hybrid` |
| `experienceLevel` | `intern`, `entry`, `mid`, `senior` |
| `currency` | `INR`, `USD`, `EUR`, `GBP` |
| `salaryPeriod` | `month`, `year` |
| `jobStatus` | `draft`, `published`, `closed`, `removed` |
| `applicationStatus` | `submitted`, `under_review`, `shortlisted`, `hired`, `rejected`, `withdrawn` |

These values live in one shared backend constants file and mirrored frontend label maps; docs, API, tests, and UI must use the same values.

## 3. Entity-relationship overview

```mermaid
erDiagram
    USER ||--o| SEEKER_PROFILE : "has"
    USER ||--o| COMPANY : "owns"
    USER ||--o{ JOB : "posts"
    COMPANY ||--o{ JOB : "is shown on"
    USER ||--o{ APPLICATION : "submits as applicant"
    USER ||--o{ APPLICATION : "reviews as recruiter"
    JOB ||--o{ APPLICATION : "receives"
    USER ||--o{ SAVED_JOB : "saves as job seeker"
    JOB ||--o{ SAVED_JOB : "is saved in"
```

An Administrator is a `User` with role `admin` and has no SeekerProfile, Company, Job Posting, Application, or Saved Job of their own in normal operation.

## 4. Collections

### 4.1 `users` — User

| Field | Type | Required | Rules / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | Exposed as `id` |
| `name` | String | yes | Trimmed, 2–80 characters; display name for all roles |
| `email` | String | yes | Trimmed, lowercased, valid email, 5–254 characters, unique |
| `passwordHash` | String | yes | bcrypt hash; `select: false`; never serialized |
| `role` | enum `role` | yes | Immutable after creation; public registration allows only `job_seeker` or `recruiter` |
| `status` | enum `userStatus` | yes | Default `active`; `suspended` blocks authentication/API access |
| `createdAt`, `updatedAt` | Date | auto | Timestamps |

**Indexes:** `{ email: 1 }` unique; `{ role: 1, status: 1, createdAt: -1 }` for Administrator user lists.

### 4.2 `seekerprofiles` — SeekerProfile

One document per Job Seeker, created lazily on first profile read/update.

| Field | Type | Required | Rules / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | |
| `user` | ObjectId → User | yes | Unique; must reference a `job_seeker` User (enforced in module) |
| `phone` | String | no | Default `""`, max 20 characters |
| `location` | String | no | Default `""`, max 100 characters |
| `headline` | String | no | Default `""`, max 120 characters |
| `summary` | String | no | Default `""`, max 2,000 characters |
| `skills` | [String] | no | Default `[]`, max 30 items, each 1–50 characters, trimmed, de-duplicated case-insensitively |
| `education` | [Education] | no | Default `[]`, max 10 entries |
| `experience` | [Experience] | no | Default `[]`, max 10 entries |
| `links` | Object | no | `{ linkedin, portfolio, github }`, each default `""`; valid `http(s)` URL or empty; max 300 characters each; `_id: false` |
| `resume` | ResumeMeta \| null | no | Default `null`; active Resume metadata (see below) |
| `createdAt`, `updatedAt` | Date | auto | Timestamps |

**Education entry** (`_id: false`): `institution` String required 1–150; `degree` String required 1–100; `fieldOfStudy` String default `""` max 100; `startYear` Integer required 1950–(current year + 10); `endYear` Integer nullable, and when present must be ≥ `startYear`.

**Experience entry** (`_id: false`): `company` String required 1–150; `title` String required 1–100; `location` String default `""` max 100; `startDate` String required `YYYY-MM`; `endDate` String nullable `YYYY-MM`; `current` Boolean default `false`; `description` String default `""` max 1,000. When `current` is true, `endDate` must be `null`; when false, `endDate` is required and must be ≥ `startDate`.

**ResumeMeta** (`_id: false`): `storedName` String required (UUID + `.pdf`, internal only, never returned by the API); `originalName` String required 1–255 (sanitized for headers); `mimeType` String required, exactly `application/pdf`; `size` Number required, 1 byte–5 MB; `uploadedAt` Date required.

**Indexes:** `{ user: 1 }` unique; `{ "resume.storedName": 1 }` non-unique for reference checks.

### 4.3 `companies` — CompanyProfile

| Field | Type | Required | Rules / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | |
| `owner` | ObjectId → User | yes | Unique; must reference an active/recruiter User at creation; immutable |
| `name` | String | yes | Trimmed, 2–100 characters; unique case-insensitively |
| `industry` | enum `industry` | yes | |
| `size` | enum `companySize` | yes | |
| `location` | String | yes | Trimmed, 2–100 characters (e.g., "Pune, India") |
| `website` | String \| null | no | Default `null`; if present, valid `http(s)` URL, max 200 characters |
| `description` | String | yes | Trimmed, 20–2,000 characters |
| `createdAt`, `updatedAt` | Date | auto | Timestamps |

**Indexes:** `{ owner: 1 }` unique; `{ name: 1 }` unique with case-insensitive collation (`{ locale: "en", strength: 2 }`); the module also compares normalized names before create/update to return a friendly `COMPANY_NAME_TAKEN` error instead of a raw duplicate-key failure.

### 4.4 `jobs` — JobPosting

| Field | Type | Required | Rules / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | |
| `title` | String | yes | Trimmed, 3–100 characters |
| `description` | String | yes | Trimmed, 50–5,000 characters |
| `responsibilities` | [String] | no | Default `[]`, max 20 items, each 3–200 characters |
| `requirements` | [String] | yes | Min 1, max 20 items, each 3–200 characters |
| `skills` | [String] | yes | Min 1, max 30 items, each 1–50 characters, de-duplicated case-insensitively |
| `category` | enum `category` | yes | |
| `employmentType` | enum `employmentType` | yes | |
| `workMode` | enum `workMode` | yes | |
| `experienceLevel` | enum `experienceLevel` | yes | |
| `location` | String | yes | Trimmed, 2–100 characters; required even for remote roles (company/role base location) |
| `salary` | Salary \| null | no | Default `null`; when present all four subfields required |
| `company` | ObjectId → CompanyProfile | yes | Derived from the owning Recruiter's Company Profile; immutable; never accepted from client input |
| `postedBy` | ObjectId → User | yes | Owning Recruiter; immutable |
| `status` | enum `jobStatus` | yes | Default `draft` |
| `publishedAt` | Date \| null | no | Default `null`; set to now on each transition into `published` (create published, publish, reopen) |
| `closedAt` | Date \| null | no | Default `null`; set on entering `closed`; cleared on entering `published` |
| `removedAt` | Date \| null | no | Default `null`; set on entering `removed`; cleared on `restore` |
| `createdAt`, `updatedAt` | Date | auto | Timestamps |

**Salary subdocument** (`_id: false`): `min` Number required integer 0–1,000,000,000; `max` Number required integer ≥ `min` and ≤ 1,000,000,000; `currency` enum currency required; `period` enum salaryPeriod required.

**Indexes:** `{ status: 1, publishedAt: -1 }` for public listing; `{ postedBy: 1, status: 1, updatedAt: -1 }` for Recruiter lists; `{ company: 1, status: 1 }` for company lookups. Keyword search uses escaped regex scans over title/description/skills (see Architecture §3.7); no text index is required for the MVP.

### 4.5 `applications` — Application

| Field | Type | Required | Rules / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | |
| `job` | ObjectId → JobPosting | yes | Immutable; must reference a Published posting at creation |
| `applicant` | ObjectId → User | yes | Immutable; must reference a `job_seeker` User |
| `recruiter` | ObjectId → User | yes | Immutable copy of `job.postedBy` for access checks and efficient listing |
| `coverNote` | String | no | Default `""`, trimmed, max 1,500 characters |
| `resume` | ResumeMeta | yes | Deep copy of the active Resume metadata at submission; immutable **Submitted Resume** |
| `status` | enum `applicationStatus` | yes | Default `submitted` |
| `statusHistory` | [StatusChange] | yes | Starts with one entry; append-only; module appends on every transition |
| `createdAt`, `updatedAt` | Date | auto | Timestamps |

**StatusChange** (`_id: false`): `status` enum `applicationStatus` required; `changedBy` ObjectId → User required; `changedAt` Date required, default now. Initial entry: `{ status: "submitted", changedBy: applicant, changedAt: now }`.

**Indexes:** `{ job: 1, applicant: 1 }` unique (one Application per Job Posting per Job Seeker, ever); `{ recruiter: 1, status: 1, createdAt: -1 }`; `{ job: 1, status: 1, createdAt: -1 }`; `{ applicant: 1, createdAt: -1 }`. For Administrator list ordering, the module also sorts by `createdAt`; add `{ status: 1, createdAt: -1 }` if admin volume warrants it.

### 4.6 `savedjobs` — SavedJob

| Field | Type | Required | Rules / notes |
| --- | --- | --- | --- |
| `_id` | ObjectId | auto | |
| `jobSeeker` | ObjectId → User | yes | Immutable; must reference a `job_seeker` User |
| `job` | ObjectId → JobPosting | yes | Immutable; must be Published when created |
| `createdAt`, `updatedAt` | Date | auto | `createdAt` is the "saved at" time for ordering |

**Indexes:** `{ jobSeeker: 1, job: 1 }` unique; `{ jobSeeker: 1, createdAt: -1 }` for listing; `{ job: 1 }` for cleanup when a Job Posting is deleted.

## 5. Index summary

| Collection | Index | Purpose |
| --- | --- | --- |
| `users` | `{ email: 1 }` unique | Login lookup and unique accounts |
| `users` | `{ role: 1, status: 1, createdAt: -1 }` | Administrator user list/search filters |
| `seekerprofiles` | `{ user: 1 }` unique | One profile per Job Seeker |
| `seekerprofiles` | `{ "resume.storedName": 1 }` | Find profiles referencing a resume file before cleanup |
| `companies` | `{ owner: 1 }` unique | One Company Profile per Recruiter |
| `companies` | `{ name: 1 }` unique, case-insensitive collation | Unique company names; search by company name |
| `jobs` | `{ status: 1, publishedAt: -1 }` | Public job listing and newest sort |
| `jobs` | `{ postedBy: 1, status: 1, updatedAt: -1 }` | Recruiter's own Job Postings |
| `jobs` | `{ company: 1, status: 1 }` | Company lookups and job counts |
| `applications` | `{ job: 1, applicant: 1 }` unique | One Application per Job Posting per Job Seeker, ever |
| `applications` | `{ recruiter: 1, status: 1, createdAt: -1 }` | Recruiter applicant lists |
| `applications` | `{ job: 1, status: 1, createdAt: -1 }` | Applicants for a specific Job Posting |
| `applications` | `{ applicant: 1, createdAt: -1 }` | Job Seeker's own Applications |
| `savedjobs` | `{ jobSeeker: 1, job: 1 }` unique | One Saved Job per pair; idempotent save |
| `savedjobs` | `{ jobSeeker: 1, createdAt: -1 }` | Saved Jobs list newest first |
| `savedjobs` | `{ job: 1 }` | Cascade cleanup on Job Posting deletion |

Indexes are declared on Mongoose schemas with `unique: true` where applicable; Phase 8 verifies they exist in the target database (`syncIndexes`/Atlas index view) before the demo.

## 6. Business invariants

1. **Unique identity:** email, Company Profile `owner`, and Company Profile name (case-insensitive) are unique.
2. **Role consistency:** a SeekerProfile belongs to a `job_seeker`; a Company Profile owner is a `recruiter`; a SavedJob's `jobSeeker` and an Application's `applicant` are `job_seekers`; an Application's `recruiter` is the Job Posting's `postedBy`. Roles never change.
3. **Company-derived posting:** a Job Posting's `company` always equals its owning Recruiter's Company Profile at creation; the API never accepts `company`, `postedBy`, or `status` (except create's draft/published choice) from arbitrary client fields.
4. **Public visibility:** exactly the `published` Job Postings are visible on public endpoints and eligible for new Applications and Saved Jobs.
5. **One Application per pair, ever:** the unique index remains even after Withdrawn/Rejected; a Job Seeker cannot reapply to the same Job Posting.
6. **Submission gates:** an Application requires a Published Job Posting and an active Resume; it snapshots the Submitted Resume, copies `recruiter`, and creates the first Application History entry atomically in the same document.
7. **Immutable submission evidence:** `job`, `applicant`, `recruiter`, `resume`, `coverNote`, and existing `statusHistory` entries never change. Only `status` and appended history entries change.
8. **Legal transitions only:** Application and Job Posting status changes follow §7 state machines; terminal statuses never change; invalid transitions return `409`.
9. **Resume file retention:** replacing a Resume deletes the old stored file only when no Application references that `storedName`; files referenced by any Application are retained.
10. **Deletion safety:** a Job Posting can be deleted only when `draft`, or `closed` with zero Applications. Deletion removes its Saved Jobs. Published, removed, and applied-to postings are retained.
11. **Suspension semantics:** a `suspended` Recruiter has all `published` Job Postings closed; reactivation does not republish. Suspended Users fail every authenticated request, not just login.
12. **No orphan references:** a Company Profile is not deleted while its Recruiter exists; a Job Posting with Applications is not deleted; Saved Jobs to deleted postings are removed in the delete operation.

## 7. Lifecycle state machines

### 7.1 Job Posting status

```mermaid
stateDiagram-v2
    [*] --> draft : Recruiter creates draft
    [*] --> published : Recruiter creates published
    draft --> published : publish
    published --> closed : close
    closed --> published : reopen
    published --> removed : Administrator removes
    closed --> removed : Administrator removes
    removed --> closed : Administrator restores
    draft --> [*] : delete
    closed --> [*] : delete if zero Applications
```

- On entering `published`: `publishedAt = now`, `closedAt = null`, `removedAt = null`.
- On entering `closed`: `closedAt = now`, `removedAt = null`.
- On entering `removed`: `removedAt = now`; `closedAt` is left as-is if already closed, otherwise `null`.
- On `restore`: status becomes `closed`, `closedAt = now`, `removedAt = null`. The Recruiter may then reopen.
- `publishedAt` records the latest publication time and drives the newest/oldest sort.

### 7.2 Application Status

```mermaid
stateDiagram-v2
    [*] --> submitted : Job Seeker applies
    submitted --> under_review : Recruiter
    submitted --> shortlisted : Recruiter
    submitted --> rejected : Recruiter
    submitted --> withdrawn : Applicant
    under_review --> shortlisted : Recruiter
    under_review --> rejected : Recruiter
    under_review --> withdrawn : Applicant
    shortlisted --> hired : Recruiter
    shortlisted --> rejected : Recruiter
    shortlisted --> withdrawn : Applicant
    hired --> [*]
    rejected --> [*]
    withdrawn --> [*]
```

| Target status | Allowed from | Actor |
| --- | --- | --- |
| `under_review` | `submitted` | Recruiter (owning Job Posting) |
| `shortlisted` | `submitted`, `under_review` | Recruiter (owning Job Posting) |
| `hired` | `shortlisted` | Recruiter (owning Job Posting) |
| `rejected` | `submitted`, `under_review`, `shortlisted` | Recruiter (owning Job Posting) |
| `withdrawn` | `submitted`, `under_review`, `shortlisted` | Applicant only |

Every accepted transition appends a StatusChange with the actor's User ID. No dedicated "reopen" transition exists for terminal statuses.

## 8. Field exposure rules

| Data | Public | Owner | Recruiter (own Job Posting) | Administrator |
| --- | --- | --- | --- | --- |
| Published Job Posting fields + Company Profile summary/details | Yes | — | Yes (all statuses for own postings) | Yes (all postings) |
| User name/email | No | Own | Applicant's name/email for Applications to own postings | All Users |
| SeekerProfile fields + resume metadata | No | Own | Applicant's profile + Submitted Resume for own postings | Read-only for User detail; submitted resumes via Applications |
| Active Resume file | No | Own download | No (only Submitted Resume for Applications) | No direct active-resume download |
| Submitted Resume file | No | Own Application | Own postings' Applications | Read-only download |
| Company Profile owner/contact | No | Own | Own | All |
| `passwordHash`, `storedName`, `__v`, internal indexes | Never | Never | Never | Never |

Mappers build every response explicitly; lean queries use projections that omit `passwordHash` and internal fields. Admin endpoints add fields (such as `owner`, `applicationCount`, profile detail) only in their own DTOs.

## 9. Side-effect summary

| Trigger | Documents/files affected | Application data |
| --- | --- | --- |
| Replace active Resume | New file written; SeekerProfile.resume replaced; old file removed only if unreferenced | Previously submitted Applications keep old Submitted Resume |
| Close Job Posting | Job.status = closed, closedAt = now | Unchanged; no new Applications/saves allowed |
| Delete Job Posting (allowed) | Saved Jobs for job deleted; Job deleted | None exist by rule |
| Remove Job Posting (Administrator) | Job.status = removed, removedAt = now | Unchanged; recruiter can still process; no new Applications/saves; hidden from public and saved lists |
| Restore Job Posting (Administrator) | Job.status = closed, closedAt = now, removedAt = null | Unchanged; recruiter may reopen |
| Suspend Recruiter | User.status = suspended; all their `published` jobs become `closed` with closedAt = now | Unchanged; resumes when Recruiter is reactivated and reopens jobs |
| Suspend Job Seeker | User.status = suspended | Unchanged; still visible to Recruiters/Administrator |
| Unsuspend User | User.status = active | Unchanged; Recruiter's postings remain Closed |

## 10. Derived dashboard queries

Administrator statistics are computed on request from current collections (no cached counters table in the MVP):

- **Users:** count by `role` and by `status`; count created in the last 7 days.
- **Job Postings:** count by `status`; count created in the last 7 days.
- **Applications:** total and count by `status`; count created in the last 7 days.
- **Application counts per Job Posting** for Recruiter/Administrator job lists: aggregation or grouped count on `applications` by `job` for the page's job IDs.
- **Job counts per Recruiter** for Administrator user detail: grouped count on `jobs` by `status` for that `postedBy`.

All counts use indexes described in §5. If dataset size grows, cached counters or aggregation pipelines can replace these queries without changing the API.

## 11. Evolution notes

- New fields should be additive and optional or have defaults; update this document and the API spec in the same phase.
- If multi-community or multi-recruiter companies are introduced, Company ownership changes from `owner` to a membership collection and Job ownership rules are revisited in a new ADR.
- If cloud storage replaces local disk (ADR-0003), ResumeMeta gains a storage key/provider field; existing `storedName` values can be migrated behind the storage adapter.
- If email delivery or password reset is added, User gains verification/reset token fields with expiry and one-time-use semantics.

