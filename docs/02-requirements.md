# 02 · Requirements Specification

| Field | Value |
| --- | --- |
| Status | Draft for review — Phase 0 baseline |
| Version | 0.1.0 |
| Last updated | 2026-12-24 |
| Sources | [Project Proposal](01-project-proposal.md), [PRODUCT.md](../PRODUCT.md), [GLOSSARY.md](../GLOSSARY.md) |

Canonical terms are defined in [GLOSSARY.md](../GLOSSARY.md): **Job Seeker**, **Applicant**, **Recruiter**, **Administrator**, **Company Profile**, **Job Posting**, **Application**, **Submitted Resume**, and **Application Status**. Priorities use MoSCoW: **Must** (MVP gate), **Should** (include unless it blocks Must work), **Could** (only if time allows).

## 1. Purpose and audience

This specification turns the project proposal into testable requirements for the three user roles and the system as a whole. It is the reference for architecture, UI, tests, and phase acceptance. Where this document and the proposal differ, this document (after approval) is authoritative.

## 2. Actors and goals

| Actor | Primary goal | Success looks like |
| --- | --- | --- |
| **Job Seeker** | Find relevant roles and apply with minimal friction | Registers, completes profile and resume, searches jobs, saves interesting roles, submits an Application, and can see its current status |
| **Recruiter** | Fill vacancies from a credible company page | Creates a Company Profile, publishes Job Postings, reviews Applicants, and moves Applications to Shortlisted, Hired, or Rejected |
| **Administrator** | Keep the platform trustworthy and observable | Sees platform statistics, manages accounts, moderates Job Postings, and can inspect application activity without altering hiring decisions |
| **Visitor** (unauthenticated) | Understand the product and browse jobs | Lands on the home page, browses/searches Published Job Postings, and is prompted to sign in when applying or saving |

## 3. Functional requirements

### 3.1 Authentication and accounts

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-AUTH-01 | A visitor can register as a **Job Seeker** or **Recruiter** with name, email, password, and role; registration signs the new User in immediately. | Must |
| FR-AUTH-02 | Public registration never creates an Administrator; an `admin` role in the payload is rejected. | Must |
| FR-AUTH-03 | An **Active Account** can sign in with email and password; invalid credentials return one generic error that does not reveal whether the email exists. | Must |
| FR-AUTH-04 | A **Suspended Account** cannot sign in and cannot continue using an existing session. | Must |
| FR-AUTH-05 | A signed-in User can sign out, which clears the session cookie. | Must |
| FR-AUTH-06 | On app load, the client restores the session from the server and knows the User's role, suspension state, and onboarding flags (`hasResume`, `hasCompany`). | Must |
| FR-AUTH-07 | Every protected API endpoint and every role-specific client route enforces role and ownership on the server; hiding a button is never the only control. | Must |
| FR-AUTH-08 | After sign-in or registration, Users land on their role home: Job Seeker → `/dashboard`, Recruiter → `/recruiter`, Administrator → `/admin`. A safe `next` path may override the landing page. | Must |
| FR-AUTH-09 | Unauthenticated access to a protected route redirects to `/login?next=…` with a brief explanation; an authenticated User without the required role sees a Forbidden page. | Must |
| FR-AUTH-10 | A public Administrator account is created only by an idempotent seed script using environment-provided credentials. | Must |

### 3.2 Job Seeker profile and resume

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-PROF-01 | A Job Seeker can view their profile: full name, email (read-only here), phone, location, headline, summary, skills, education entries, experience entries, and links (LinkedIn, portfolio, GitHub). | Must |
| FR-PROF-02 | A Job Seeker can edit and save profile fields. Arrays are replaced when supplied; partial updates leave other fields unchanged. | Must |
| FR-PROF-03 | A Job Seeker can upload or replace one active **Resume** as a PDF (max 5 MB). The server validates type and size, stores the file privately, and returns resume metadata. | Must |
| FR-PROF-04 | A Job Seeker can download their own active Resume; nobody else can download it through the profile endpoint. | Must |
| FR-PROF-05 | Replacing a Resume keeps the previous file available for any Application that already references it as a **Submitted Resume**. | Must |
| FR-PROF-06 | The profile form validates field limits and entry rules and shows errors next to the offending fields; unsaved changes must not be silently discarded without a prompt. | Should |

### 3.3 Company profile

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-COMP-01 | A Recruiter can create one **Company Profile** with name, industry, company size, location, optional website, and description. | Must |
| FR-COMP-02 | A Recruiter can view and update their own Company Profile. | Must |
| FR-COMP-03 | Each Recruiter owns at most one Company Profile, and Company Profile names are unique case-insensitively across the platform. | Must |
| FR-COMP-04 | A Recruiter must have a Company Profile before creating, publishing, or reopening a Job Posting. | Must |
| FR-COMP-05 | Company Profiles are not publicly searchable in the MVP; company details appear only within Job Postings. | Must |

### 3.4 Job postings

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-JOB-01 | A Recruiter can create a Job Posting as Draft or directly Published, with title, description, responsibilities, requirements, skills, category, employment type, work mode, experience level, location, and optional salary. The Company Profile is derived from the Recruiter and cannot be supplied by the client. | Must |
| FR-JOB-02 | A Recruiter can list only their own Job Postings, filterable by status and ordered by most recently updated first, including application counts. | Must |
| FR-JOB-03 | A Recruiter can view any of their own Job Postings in any status. | Must |
| FR-JOB-04 | A Recruiter can edit their own Job Posting while it is Draft, Published, or Closed; Removed Job Postings are read-only to the Recruiter. | Must |
| FR-JOB-05 | A Recruiter can publish their own Draft or Closed Job Posting. Publishing sets it public and open for Applications; republishing updates its publication time. | Must |
| FR-JOB-06 | A Recruiter can close their own Published Job Posting. Closing stops new Applications and new saves but preserves existing Applications. | Must |
| FR-JOB-07 | A Recruiter can delete their own Job Posting only when it is Draft, or Closed with zero Applications. Deletion removes related Saved Jobs and cannot be undone. | Must |
| FR-JOB-08 | Anyone, signed in or not, can browse and view Published Job Postings. Non-published postings are never exposed by public endpoints. | Must |
| FR-JOB-09 | Public Job Posting detail shows the full description, responsibilities, requirements, skills, salary (or "Not disclosed"), and Company Profile details. | Must |

### 3.5 Job discovery and saved jobs

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-SRCH-01 | Public job search matches a keyword (`q`) case-insensitively against title, description, skills, and company name. An empty query matches all Published Job Postings. | Must |
| FR-SRCH-02 | Search supports filters for location (partial match), employment type, work mode, experience level, and category; filters combine with AND. | Must |
| FR-SRCH-03 | Results can be sorted by newest published first (default) or oldest published first. | Must |
| FR-SRCH-04 | Results are paginated (`page`, `limit`, default 10, maximum 50) with total count and total pages. | Must |
| FR-SRCH-05 | Job Seeker search and filter state is reflected in the URL so Back/Forward, refresh, and shared links preserve it; a clear-all action resets filters. | Must |
| FR-SAVE-01 | A Job Seeker can save a Published Job Posting. Saving is idempotent and does not create duplicates. | Must |
| FR-SAVE-02 | A Job Seeker can remove a Saved Job at any time, including after the Job Posting closes. | Must |
| FR-SAVE-03 | A Job Seeker can view their Saved Jobs newest first. Closed Job Postings remain visible with a Closed label and no Apply action; Removed Job Postings are hidden from the list. | Must |
| FR-SAVE-04 | Only active Published Job Postings can be newly saved; Recruiters and Administrators cannot have Saved Jobs. | Must |

### 3.6 Applications

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-APP-01 | A Job Seeker can apply to a Published Job Posting with their active Resume and an optional Cover Note (max 1,500 characters). | Must |
| FR-APP-02 | An Application cannot be submitted without an active Resume; the API refuses it and the UI guides the Job Seeker to upload one. | Must |
| FR-APP-03 | A Job Seeker can have at most one Application per Job Posting, ever. Duplicate attempts, including after withdrawal, are rejected. | Must |
| FR-APP-04 | Submitting an Application stores an immutable **Submitted Resume** and an initial Application History entry (`submitted`, by the Applicant). | Must |
| FR-APP-05 | A Job Seeker can list their own Applications with Job Posting and Company Profile summary, status, and dates; list is newest first, paginated, and filterable by status. | Must |
| FR-APP-06 | A Job Seeker can view their own Application detail, including its full Application History; the Submitted Resume is downloadable by the Applicant. | Must |
| FR-APP-07 | A Job Seeker can withdraw their own Application while it is Submitted, Under Review, or Shortlisted; the status becomes Withdrawn and this is final. | Must |
| FR-APP-08 | A Recruiter can list Applicants for their own Job Postings, newest first, paginated, and filterable by status, with the Job Posting identified. | Must |
| FR-APP-09 | A Recruiter can view full detail for an Application to their own Job Posting, including Applicant name, email, profile fields, Cover Note, Submitted Resume, and Application History. | Must |
| FR-APP-10 | A Recruiter can move an Application through the allowed transitions: Submitted or Under Review → Shortlisted; Shortlisted → Hired; Submitted, Under Review, or Shortlisted → Rejected. Every change is appended to Application History. | Must |
| FR-APP-11 | A Recruiter can download the Submitted Resume for Applications to their own Job Postings only. | Must |
| FR-APP-12 | An Applicant cannot edit or delete a submitted Application, change its status, or apply on behalf of another User. | Must |
| FR-APP-13 | Closing or removing a Job Posting does not delete existing Applications; Recruiters can still review and transition them, while the closed or removed Job Posting accepts no new Applications. | Must |
| FR-APP-14 | A Recruiter can view dashboard counts scoped to their own Job Postings: Job Postings by status and Applications by status. | Must |

### 3.7 Administrator

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-ADMIN-01 | The Administrator can view platform statistics: User counts by role and suspended count, Job Posting counts by status, Application counts by status and total, and new Users/Jobs/Applications in the last 7 days. | Must |
| FR-ADMIN-02 | The Administrator can list and search all Users, filterable by role and account status, paginated, newest first. | Must |
| FR-ADMIN-03 | The Administrator can view User detail: for Job Seekers, profile data and resume metadata; for Recruiters, Company Profile and Job Posting counts. | Must |
| FR-ADMIN-04 | The Administrator can suspend or reactivate any non-Administrator account. Suspending an already suspended account or reactivating an active account is a harmless no-op. | Must |
| FR-ADMIN-05 | Suspending a Recruiter closes all of that Recruiter's Published Job Postings. Reactivating the Recruiter does not republish them. | Must |
| FR-ADMIN-06 | The Administrator can list and search all Job Postings, filterable by status, with owning Recruiter, Company Profile, and application count. | Must |
| FR-ADMIN-07 | The Administrator can remove a Published or Closed Job Posting and restore a Removed Job Posting to Closed. Removed Job Postings are hidden from public pages and the Recruiter's edit/publish actions. | Must |
| FR-ADMIN-08 | The Administrator can view all Applications read-only, filterable by status and Job Posting, and can open detail including Applicant data, Application History, and Submitted Resume download. | Must |
| FR-ADMIN-09 | The Administrator cannot suspend an Administrator account, change an Application Status, edit profiles, or publish Job Postings. | Must |

### 3.8 Cross-cutting user experience

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-UX-01 | All screens are usable from 360 px mobile width through wide desktop; tables provide a usable mobile alternative. | Must |
| FR-UX-02 | Every data-driven screen handles loading, empty, error, and success states with a clear next action. | Must |
| FR-UX-03 | Forms validate on the client with inline messages and again on the server; server errors map back to fields or a form-level alert. | Must |
| FR-UX-04 | The interface meets the accessibility requirements in [UI/UX §10](06-ui-ux-specification.md#10-accessibility) and [Security & Privacy](07-security-and-privacy.md). | Must |
| FR-UX-05 | Destructive or irreversible actions (delete Job Posting, withdraw Application, reject/hire Applicant, remove Job Posting, suspend User) require explicit confirmation explaining the consequence. | Must |
| FR-UX-06 | An expired or invalid session on a protected action redirects to sign-in with a return path and a non-blaming message; public pages remain usable. | Must |
| FR-UX-07 | Forbidden and Not Found pages explain what happened and link back to the User's role home or job search. | Must |
| FR-UX-08 | Toasts confirm completed actions but never carry the only copy of an error or the only route to recovery. | Should |

## 4. Business rules

### 4.1 Role and ownership rules

- A User has exactly one role; roles never change after registration.
- A Recruiter owns exactly one Company Profile and can act only on Job Postings they created.
- A Job Posting's Company Profile is derived from its owning Recruiter at creation and is immutable; clients cannot set or change it.
- A Recruiter can view only Applications attached to their own Job Postings; an Administrator can view all Applications without changing them.
- A Job Seeker can access only their own profile, active Resume, Saved Jobs, and Applications.

### 4.2 Job Posting lifecycle

| From | Action / To | Who | Notes |
| --- | --- | --- | --- |
| — | Create → Draft | Owning Recruiter | Requires a Company Profile |
| — | Create → Published | Owning Recruiter | Sets `publishedAt`; requires complete valid fields |
| Draft | Publish → Published | Owning Recruiter | Sets `publishedAt`, clears `closedAt` |
| Published | Close → Closed | Owning Recruiter | Sets `closedAt`; stops new Applications and saves |
| Closed | Publish → Published | Owning Recruiter | Reopen; sets `publishedAt` to now, clears `closedAt` |
| Draft, Published, Closed | Edit fields (status unchanged) | Owning Recruiter | Not allowed while Removed |
| Draft | Delete | Owning Recruiter | Only if zero Applications (normally always true) |
| Closed | Delete | Owning Recruiter | Only if zero Applications; cascades Saved Jobs |
| Published, Closed | Remove → Removed | Administrator | Sets `removedAt`; hides from public; Recruiter read-only |
| Removed | Restore → Closed | Administrator | Sets `closedAt` to now, clears `removedAt`; Recruiter may reopen |

Only a Published Job Posting is publicly visible or accepts new Applications or Saved Jobs. Draft, Closed, and Removed postings return "not found" on public endpoints.

### 4.3 Application Status lifecycle

```text
submitted ──► under_review ──► shortlisted ──► hired
    │              │               │
    ├──────────────┴───────────────┴──► rejected
    └──────────────┴───────────────┴──► withdrawn   (Applicant only)
```

- Recruiters may skip stages forward: `submitted → shortlisted`, `submitted → rejected`, `under_review → rejected`.
- `hired`, `rejected`, and `withdrawn` are terminal. No transitions leave them.
- Only the Applicant can withdraw, and only from `submitted`, `under_review`, or `shortlisted`.
- Every transition appends `{ status, changedBy, changedAt }` to Application History. History is append-only; the initial entry always exists.
- The submitted Resume and Cover Note are immutable after submission.
- One Application per `(Job Posting, Job Seeker)` exists forever, including after Withdrawn or Rejected.

### 4.4 Account suspension rules

- Suspending a Job Seeker blocks sign-in and API access immediately; their Applications and Application History are preserved.
- Suspending a Recruiter blocks sign-in and API access immediately and closes all their Published Job Postings in the same operation. Existing Applications remain available for review once the Recruiter is reactivated, or to the Administrator at any time.
- Reactivating a Recruiter restores access but does not republish any Job Posting.
- Administrator accounts cannot be suspended.
- Suspension is not deletion. Permanent account deletion is out of scope for the MVP.

## 5. Non-functional requirements

Targets are verified in Phase 8 unless noted; "p95" means 95th percentile.

| ID | Requirement |
| --- | --- |
| NFR-SEC-01 | Passwords are stored only as bcrypt hashes (cost 12; lower cost allowed only in automated tests). Authentication uses a signed JWT in an HTTP-only cookie. See [Security & Privacy](07-security-and-privacy.md). |
| NFR-SEC-02 | Authorization is enforced server-side on every protected endpoint, including role, ownership, and account-status checks. Deny by default. |
| NFR-SEC-03 | All input is validated server-side: whitelist writable fields, validate ObjectIds and enums, escape search regex, limit JSON bodies to 100 KB, pagination to 50 items, and uploads to 5 MB. |
| NFR-SEC-04 | Authentication endpoints are rate limited (20 requests / 15 min / IP); general API endpoints are rate limited (300 requests / 15 min / IP). Limits are configurable by environment. |
| NFR-SEC-05 | Secrets live only in environment variables; production responses never include stack traces or internal paths; logs never contain passwords, tokens, or resume contents. |
| NFR-SEC-06 | Resume files are stored outside any public/static directory with unguessable names and streamed only through authenticated, authorized download endpoints. |
| NFR-PERF-01 | On a typical demo host and dataset (up to ~10,000 Job Postings), read API endpoints respond at p95 under 500 ms and write endpoints at p95 under 800 ms, excluding file upload transfer time. |
| NFR-PERF-02 | Core public pages (Home, Jobs, Job detail) target Lighthouse Performance ≥ 85 on mobile and ≥ 90 on desktop, with no blocking layout shifts from web-font loading. |
| NFR-REL-01 | All API errors use one error envelope with a stable code and useful message; unexpected failures are logged server-side and returned as a generic 500. `/api/v1/health` reports API and database status. |
| NFR-REL-02 | Critical invariants (unique email, one Company Profile per Recruiter, one Application per Job Posting and Job Seeker, one Saved Job per pair) are enforced by unique indexes as well as module logic, so concurrent requests cannot duplicate them. |
| NFR-USE-01 | The interface targets WCAG 2.2 AA: keyboard operability, visible focus, semantic headings/landmarks, accessible names, 4.5:1 body-text contrast, non-color status cues, reduced-motion support, and accessible error announcements. |
| NFR-COMPAT-01 | Supports current and previous major versions of Chrome, Edge, Firefox, and Safari at widths from 360 px to 1440 px and above. |
| NFR-MAINT-01 | Code is organized by feature module, uses shared lint/format rules, validates environment variables at startup, and keeps documentation in sync with behavior. |
| NFR-PRIV-01 | Collect only data needed for hiring workflows. Job Seeker profiles and Resumes are never publicly listed and are visible only to the owner, Recruiters for the Job Postings applied to, and the Administrator as specified. |
| NFR-OPS-01 | Production runs as one Node.js web service serving the built SPA and API, with MongoDB Atlas and a persistent upload directory. Health checks and backup steps are documented. |

## 6. Data, validation, and API conventions

- Field definitions, limits, enums, and indexes are specified in [Data Model](04-data-model.md); endpoints, payloads, and errors are specified in [API Specification](05-api-specification.md).
- JSON uses `camelCase` keys and `snake_case` enum values. Identifiers are exposed as `id` strings; Mongo internals (`_id`, `__v`, `passwordHash`, stored file names) never appear in responses except where explicitly documented as internal storage fields.
- Timestamps are ISO 8601 UTC strings. Dates with month precision (experience) use `YYYY-MM`.
- Success responses wrap payloads in `{ "data": … }`; lists add `{ "meta": { page, limit, total, totalPages } }`. Errors use `{ "error": { code, message, details? } }`.
- Unknown or protected fields in request bodies are ignored or rejected by validation; clients can never set ownership, role, status, or derived fields through generic update endpoints.
- Optional empty strings are normalized consistently: `null` for unset nullable fields, `[]` for empty lists.

## 7. Dependencies and constraints

- Node.js LTS and npm; MongoDB locally or MongoDB Atlas.
- Single-node deployment for the MVP; no Redis, message queue, or external search engine.
- Resume files live on a persistent disk; serverless/ephemeral hosts without persistent storage are unsuitable unless the storage adapter is replaced (see [ADR-0003](adr/0003-local-disk-resume-storage.md)).
- No email provider or payment gateway is required to run or evaluate the project.
- The project is delivered as a BCA internship project; scope must remain completable and demonstrable by the owner.

## 8. Phase mapping and traceability

| Area | Requirement IDs | Built in |
| --- | --- | --- |
| Authentication, roles, route guards | FR-AUTH-01–10, FR-UX-06 | Phase 2 |
| Job Seeker profile and resume | FR-PROF-01–06, FR-AUTH-06 | Phase 3 |
| Company Profile | FR-COMP-01–05 | Phase 3 |
| Job Posting management and public pages | FR-JOB-01–09 | Phase 4 |
| Discovery, filters, saved jobs, Job Seeker dashboard | FR-SRCH-01–05, FR-SAVE-01–04 | Phase 5 |
| Applications workflow and Recruiter applicant management | FR-APP-01–14 | Phase 6 |
| Administrator dashboard and oversight | FR-ADMIN-01–09 | Phase 7 |
| Cross-cutting UX, accessibility, security, performance | FR-UX-01–08, all NFRs | Continuous; audited in Phase 8 |
| Verification | All | Tests written within each phase; release gate in Phase 8 |

## 9. Out of scope for the MVP

The following are explicitly excluded unless the project owner approves a scope change:

- AI or ML matching, scoring, ranking, resume parsing, chatbots, or "recommended for you" claims.
- Chat/messaging, interview scheduling, offers, e-signatures, or background checks.
- Email/SMS notifications, job alerts, email verification, password reset, magic links, or newsletter.
- OAuth/social login, multi-factor authentication, or refresh-token rotation.
- Multiple active Resumes per Job Seeker, or resume builder templates.
- Multiple Recruiters per Company Profile, company pages as a public directory, company logos/media galleries, or company reviews.
- Recruiter-side Job Seeker search, talent pools, or direct outreach.
- Paid plans, payments, invoices, or promotions.
- Native mobile apps, offline mode, real-time updates, or push notifications.
- Multi-language UI, regional tax/salary normalization, salary conversion, or salary filters.
- Permanent account deletion, profile privacy settings, or granular consent management.
- Advanced admin analytics, exportable reports, audit log beyond Application History, impersonation, or bulk actions.
- Automated production monitoring, CDN setup, autoscaling, or managed object storage (documented as future work).

## 10. Assumptions to confirm

These baselines are assumed from the proposal and must be confirmed (or changed) before Phase 1. Each change is applied to the docs first.

| ID | Baseline assumption | If you want something different |
| --- | --- | --- |
| A1 | Resumes are stored on local disk behind a storage module, suitable for a single-server deployment. | Cloud storage (S3/Cloudinary) adds setup and credentials; would change ADR-0003 and setup docs. |
| A2 | Job Seekers have one active Resume, PDF only, up to 5 MB; older Submitted Resumes stay available to existing Applications. | Multiple resumes or DOCX support adds UI and validation work. |
| A3 | Each Recruiter owns exactly one Company Profile; company names are unique case-insensitively. | Multiple recruiters per company needs membership/invitation rules and changes the data model. |
| A4 | Job browsing is public; applying, saving, and dashboards require sign-in. | Requiring login to browse is a small guard change but reduces demo accessibility. |
| A5 | Auth uses a JWT in an HTTP-only cookie, 1-day expiry; no email verification, password reset, or refresh tokens. | Password reset/verification needs an email provider and new flows. |
| A6 | Application workflow: Submitted → Under Review → Shortlisted → Hired/Rejected; Applicant Withdraw from the first three; one Application per Job Posting ever. | Removing Under Review or allowing reapplication changes state rules, API, and tests. |
| A7 | Salary is optional, displayed only; allowed currencies are INR, USD, EUR, GBP; default INR; pay period month or year; no salary filter. | Salary filtering/conversion adds normalization rules. |
| A8 | A Job Posting can be deleted only when Draft, or Closed with zero Applications. Published must be closed first. | Allowing deletion with Applications would require deciding whether to keep orphaned application records. |
| A9 | Administrator can suspend/reactivate non-admin accounts, remove/restore Job Postings, and view Applications read-only. Suspending a Recruiter closes their Published Job Postings. | Letting Admins edit Applications or profiles increases privacy and scope risk. |
| A10 | English-only interface; INR-first formatting; WCAG 2.2 AA target; no AI features in the MVP. | Localization or AI features are separate projects. |
| A11 | Single deployable: Express serves the built SPA in production; Vite proxies `/api` in development. | Separate frontend/backend origins require revisiting cookie/CORS/CSRF design (ADR-0002). |
| A12 | Drafts validate the same required fields as Published postings; "Draft" only controls visibility. | Allowing incomplete drafts needs partial-schema and publish-validation rules. |

## 11. Change control

- After Phase 0 approval, this document is the baseline. Any behavior change updates this document, [API Specification](05-api-specification.md), [Data Model](04-data-model.md), and affected UI notes in the same phase.
- Adding a new Must requirement requires naming what is removed or deferred so the scope stays completable.
- Terminology questions are resolved in [GLOSSARY.md](../GLOSSARY.md) before code uses the term.


