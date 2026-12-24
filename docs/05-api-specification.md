# 05 · API Specification

| Field | Value |
| --- | --- |
| Status | Phase 0 baseline; Phase 1 foundation implemented (in review) |
| Version | 0.1.1 (API prefix `/api/v1`) |
| Last updated | 2026-12-24 |
| Related | [Requirements](02-requirements.md), [Architecture](03-architecture.md), [Data Model](04-data-model.md), [Security & Privacy](07-security-and-privacy.md) |

## 1. Conventions

- **Base path:** `/api/v1`. All endpoints below are relative to it.
- **Format:** JSON (UTF-8) for requests/responses unless noted. Resume upload is `multipart/form-data` with one field `resume`; Resume downloads are `application/pdf` streams.
- **Authentication:** a signed JWT in the cookie `jobconnect_token` (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production, max age 1 day). Browsers send it automatically; Axios uses `withCredentials: true`. No `Authorization` header is used in the normal flow.
- **Content type:** endpoints that accept a JSON body require `Content-Type: application/json`; form-encoded or other non-JSON bodies sent to them are rejected with `415 UNSUPPORTED_MEDIA_TYPE`. Malformed JSON returns `400 MALFORMED_JSON`. JSON bodies are limited to 100 KB; larger bodies return `413 PAYLOAD_TOO_LARGE`. Bodyless action and `DELETE` endpoints do not require a content type.
- **IDs:** responses expose `id` (24-character hex string). Malformed path IDs are treated as not found and return the resource's `404` code; malformed query IDs return `422 VALIDATION_ERROR`.
- **Timestamps:** ISO 8601 UTC strings, e.g. `2026-12-24T09:30:00.000Z`. Experience dates are `YYYY-MM`.
- **Input safety:** Zod schemas strip unknown fields. Ownership, role, status (except create's `draft|published`), `company`, `postedBy`, `recruiter`, `applicant`, `resume` snapshot, and history fields are never writable from client input.
- **Response envelopes:**
  - Single resource: `{ "data": { … } }`
  - List: `{ "data": [ … ], "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }`
  - Empty success: `204 No Content`
  - Error: `{ "error": { "code": "VALIDATION_ERROR", "message": "…", "details": [ { "field": "email", "message": "…" } ] } }` (`details` omitted when not applicable).
- **Pagination:** `page` default `1` (integer ≥ 1), `limit` default `10` (integer 1–50). Invalid values → `422 VALIDATION_ERROR`.
- **Rate limits:** auth endpoints 20 requests / 15 min / IP; all other `/api` endpoints 300 requests / 15 min / IP. Exceeding returns `429 RATE_LIMITED` with `Retry-After`.
- **Access labels:** Public; Authenticated (any active role); Job Seeker; Recruiter; Administrator; Owner (checked against the resource).

## 2. Shared DTO shapes

| DTO | Shape (fields are camelCase) |
| --- | --- |
| `UserDTO` | `{ id, name, email, role, status, createdAt, updatedAt }` |
| `SessionDTO` | `{ user: UserDTO, hasResume: boolean, hasCompany: boolean }` (flags reflect the signed-in User; irrelevant flags are `false`) |
| `ResumeMetaDTO` | `{ originalName, mimeType: "application/pdf", size, uploadedAt }` — `storedName` is never returned |
| `SeekerProfileDTO` | `{ user: { id, name, email }, phone, location, headline, summary, skills: [String], education: [Education], experience: [Experience], links: { linkedin, portfolio, github }, resume: ResumeMetaDTO \| null, updatedAt }` |
| `Education` | `{ institution, degree, fieldOfStudy, startYear, endYear \| null }` |
| `Experience` | `{ company, title, location, startDate, endDate \| null, current, description }` |
| `CompanyDTO` | `{ id, name, industry, size, location, website \| null, description, createdAt, updatedAt }` |
| `Salary` | `{ min, max, currency, period }` or `null` |
| `JobSummary` | `{ id, title, descriptionExcerpt, company: { id, name, industry, location }, location, employmentType, workMode, experienceLevel, category, salary, skills, status, publishedAt, createdAt }` |
| `JobDetail` | All `JobSummary` fields except `descriptionExcerpt`, plus `description`, `responsibilities: [String]`, `requirements: [String]`, `company: CompanyDTO`, `updatedAt`, and `viewer: { saved: boolean, applied: boolean, applicationId: String \| null, applicationStatus: ApplicationStatus \| null, isOwner: boolean }`. For guests/Administrators all viewer flags are false/null. For a Job Seeker, `saved`/`applied`/`applicationId`/`applicationStatus` reflect their own records. For a Recruiter, `isOwner` is true only when they posted the Job Posting; all other flags stay false/null. |
| `RecruiterJob` | `JobDetail` plus `applicationCount` and `closedAt`, `removedAt` |
| `ApplicationSummary` (Job Seeker list) | `{ id, job: { id, title, company: { id, name }, location, workMode, employmentType, status }, status, createdAt, updatedAt }` |
| `StatusChange` | `{ status, changedBy: { id, name, role }, changedAt }` |
| `ApplicationDetail` (Job Seeker) | `{ id, job: { id, title, descriptionExcerpt, company: CompanyDTO, location, employmentType, workMode, experienceLevel, category, salary, status, publishedAt, closedAt }, coverNote, resume: ResumeMetaDTO, status: ApplicationStatus, statusHistory: [StatusChange], createdAt, updatedAt }` |
| `ApplicantProfile` | `{ id, name, email, profile: { phone, location, headline, summary, skills, education, experience, links } }` |
| `RecruiterApplicationDetail` | `ApplicationDetail` plus `applicant: ApplicantProfile` and `recruiter: { id, name, email }` |
| `SavedJob` | `{ id, job: JobSummary, createdAt }` (closed postings keep `status: "closed"`; removed postings are omitted) |

Administrator DTOs are described with their endpoints in §3.9.

## 3. Endpoints

### 3.1 Authentication

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create a Job Seeker or Recruiter account and sign in |
| POST | `/auth/login` | Public | Sign in with email and password |
| POST | `/auth/logout` | Public (cookie optional) | Clear the session cookie |
| GET | `/auth/me` | Authenticated | Restore session and onboarding flags |

**POST `/auth/register`**

```json
{ "name": "Aarav Sharma", "email": "aarav@example.com", "password": "Str0ngPass!", "role": "job_seeker" }
```

- `name` 2–80; `email` valid, max 254; `password` 8–72 characters with at least one letter and one digit; `role` only `job_seeker` or `recruiter` (`admin` → `422 VALIDATION_ERROR`).
- `201 Created`, sets cookie, returns `{ "data": { "user": UserDTO } }`.
- Errors: `422 VALIDATION_ERROR`, `409 EMAIL_IN_USE`, `429 RATE_LIMITED`.

**POST `/auth/login`**

```json
{ "email": "aarav@example.com", "password": "Str0ngPass!" }
```

- `200 OK`, sets cookie, returns `{ "data": { "user": UserDTO } }`.
- Errors: `401 INVALID_CREDENTIALS` (same message whether email or password is wrong), `403 ACCOUNT_SUSPENDED` (only after correct credentials), `422 VALIDATION_ERROR`, `429 RATE_LIMITED`.

**POST `/auth/logout`** → `204 No Content`, clears `jobconnect_token` with matching cookie options.

**GET `/auth/me`** → `200 OK` with `SessionDTO`:

```json
{
  "data": {
    "user": { "id": "675b…", "name": "Aarav Sharma", "email": "aarav@example.com", "role": "job_seeker", "status": "active", "createdAt": "2026-12-24T09:00:00.000Z", "updatedAt": "2026-12-24T09:00:00.000Z" },
    "hasResume": true,
    "hasCompany": false
  }
}
```

Errors: `401 UNAUTHENTICATED`, `403 ACCOUNT_SUSPENDED` (also clears the cookie in the error response).

### 3.2 Job Seeker profile and resume

All endpoints require role **Job Seeker**; other roles receive `403 FORBIDDEN`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/profile` | Get own profile (creates an empty profile lazily) |
| PATCH | `/profile` | Update own profile fields |
| POST | `/profile/resume` | Upload or replace the active Resume (multipart) |
| GET | `/profile/resume` | Download own active Resume |

**PATCH `/profile`** — any subset of: `name` (2–80, updates User), `phone` (≤ 20), `location` (≤ 100), `headline` (≤ 120), `summary` (≤ 2,000), `skills` (≤ 30 items, each 1–50), `education` (≤ 10 entries; `institution`, `degree`, `startYear` required; `endYear` ≥ `startYear` if present), `experience` (≤ 10 entries; `company`, `title`, `startDate` required; `current` controls `endDate`; `endDate` ≥ `startDate`), `links` (`linkedin`, `portfolio`, `github`; each empty or `http(s)` URL ≤ 300). Supplied arrays replace the stored arrays. Returns `200` with `SeekerProfileDTO`.

**POST `/profile/resume`** — `multipart/form-data`, field `resume` (PDF, 1 byte–5 MB, extension `.pdf`, MIME `application/pdf`, magic bytes `%PDF-`). Returns `200` with `{ "data": { "resume": ResumeMetaDTO } }`.
Errors: `422 VALIDATION_ERROR` (missing file), `422 INVALID_FILE_TYPE`, `413 FILE_TOO_LARGE`, `400 UPLOAD_FAILED`.

**GET `/profile/resume`** — `200` PDF stream with `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="resume.pdf"` (original filename sanitized), `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`. Errors: `404 RESUME_NOT_FOUND`.

### 3.3 Company Profile

All endpoints require role **Recruiter**.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/company/me` | Get own Company Profile |
| POST | `/company` | Create own Company Profile (once) |
| PATCH | `/company/me` | Update own Company Profile |

**Company body** (all fields required on create): `name` (2–100), `industry` (enum), `size` (`1-10|11-50|51-200|201-500|500+`), `location` (2–100), `website` (optional `http(s)` URL ≤ 200 or `""`/`null`), `description` (20–2,000).

- `GET /company/me` → `200 { "data": CompanyDTO }` or `404 COMPANY_NOT_FOUND`.
- `POST /company` → `201 { "data": CompanyDTO }`. Errors: `409 COMPANY_ALREADY_EXISTS`, `409 COMPANY_NAME_TAKEN`, `422 VALIDATION_ERROR`.
- `PATCH /company/me` → `200 { "data": CompanyDTO }`; same errors plus `404 COMPANY_NOT_FOUND`. If the name is unchanged, no uniqueness conflict.

### 3.4 Public job discovery

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/jobs` | Public | Search and filter Published Job Postings |
| GET | `/jobs/:id` | Public | View a Published Job Posting |

**GET `/jobs` query parameters**

| Parameter | Rules |
| --- | --- |
| `q` | Optional keyword, max 100 chars; case-insensitive match on title, description, skills, and company name; empty/whitespace matches all |
| `location` | Optional partial, case-insensitive match, max 100 chars |
| `employmentType` | Optional enum `employmentType` |
| `workMode` | Optional enum `workMode` |
| `experienceLevel` | Optional enum `experienceLevel` |
| `category` | Optional enum `category` |
| `sort` | `newest` (default, `publishedAt` desc) or `oldest` (`publishedAt` asc) |
| `page`, `limit` | Standard pagination |

- `200 OK`: `{ "data": [JobSummary…], "meta": { page, limit, total, totalPages } }`. Only `status: "published"` postings are returned.
- Errors: `422 VALIDATION_ERROR` for invalid enum, sort, page, or limit.

**GET `/jobs/:id`** → `200 { "data": JobDetail }`. When the request carries a valid active session cookie, `viewer` reflects the caller's relationship to the posting (Job Seeker saved/applied state; Recruiter `isOwner`); guests and irrelevant flags are false/null. Returns `404 JOB_NOT_FOUND` for nonexistent, draft, closed, or removed postings (never reveals existence).

### 3.5 Recruiter Job Posting management

All endpoints require role **Recruiter** and ownership of the Job Posting where an `:id` is present.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/recruiter/jobs` | List own Job Postings (filter by `status`, paginated, newest updated first) |
| POST | `/recruiter/jobs` | Create a Draft or Published Job Posting |
| GET | `/recruiter/jobs/:id` | View own Job Posting in any status |
| PATCH | `/recruiter/jobs/:id` | Edit fields of own Draft, Published, or Closed posting |
| POST | `/recruiter/jobs/:id/publish` | Publish a Draft or Closed posting |
| POST | `/recruiter/jobs/:id/close` | Close a Published posting |
| DELETE | `/recruiter/jobs/:id` | Delete a Draft, or a Closed posting with zero Applications |

**Job write body**

| Field | Rules |
| --- | --- |
| `title` | Required on create, 3–100 |
| `description` | Required on create, 50–5,000 |
| `responsibilities` | Optional array, max 20, each 3–200; default `[]` |
| `requirements` | Required on create, array 1–20, each 3–200 |
| `skills` | Required on create, array 1–30, each 1–50, trimmed, de-duplicated case-insensitively |
| `category` | Required on create, enum `category` |
| `employmentType` | Required on create, enum `employmentType` |
| `workMode` | Required on create, enum `workMode` |
| `experienceLevel` | Required on create, enum `experienceLevel` |
| `location` | Required on create, 2–100 |
| `salary` | Optional; `null`/omitted = not disclosed; otherwise `{ min, max, currency, period }`, integers 0–1,000,000,000, `max ≥ min` |
| `status` | Create only: `draft` (default) or `published`. Ignored on PATCH; lifecycle endpoints change status |

```json
{
  "title": "Junior Full-Stack Developer",
  "description": "Build and maintain web applications with our product team, from API design to accessible React interfaces.",
  "responsibilities": ["Develop REST endpoints with Node.js and Express", "Build responsive React interfaces"],
  "requirements": ["Bachelor's degree in Computer Science or related field", "Working knowledge of JavaScript"],
  "skills": ["JavaScript", "React", "Node.js", "MongoDB"],
  "category": "software_it",
  "employmentType": "full_time",
  "workMode": "hybrid",
  "experienceLevel": "entry",
  "location": "Pune, India",
  "salary": { "min": 600000, "max": 900000, "currency": "INR", "period": "year" },
  "status": "draft"
}
```

- `POST /recruiter/jobs` → `201 { "data": RecruiterJob }`. Errors: `409 COMPANY_REQUIRED`, `422 VALIDATION_ERROR`. `company` and `postedBy` are derived server-side, never read from the body.
- `GET /recruiter/jobs` → `200` list of `RecruiterJob` (`status` filter optional; order `updatedAt` desc). Errors: `422 VALIDATION_ERROR`.
- `GET /recruiter/jobs/:id` → `200 { "data": RecruiterJob }`. Errors: `404 JOB_NOT_FOUND`, `403 FORBIDDEN` (not owner).
- `PATCH /recruiter/jobs/:id` → partial Job write body → `200 { "data": RecruiterJob }`. Errors: `403 FORBIDDEN`, `404 JOB_NOT_FOUND`, `409 JOB_REMOVED` (read-only while Removed), `422 VALIDATION_ERROR`.
- `POST /recruiter/jobs/:id/publish` → `200 { "data": RecruiterJob }`, allowed from `draft` or `closed`; requires an existing Company Profile (`409 COMPANY_REQUIRED`). Errors: `409 JOB_REMOVED`, `409 INVALID_JOB_TRANSITION` (already published), `403 FORBIDDEN`, `404 JOB_NOT_FOUND`.
- `POST /recruiter/jobs/:id/close` → `200 { "data": RecruiterJob }`, allowed only from `published`. Errors: `409 JOB_REMOVED`, `409 INVALID_JOB_TRANSITION`, `403 FORBIDDEN`, `404 JOB_NOT_FOUND`.
- `DELETE /recruiter/jobs/:id` → `204 No Content`. Errors: `409 JOB_REMOVED`, `409 INVALID_JOB_TRANSITION` (published must be closed first), `409 JOB_HAS_APPLICATIONS` (closed posting with Applications), `403 FORBIDDEN`, `404 JOB_NOT_FOUND`.

### 3.6 Saved Jobs

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/saved-jobs` | Job Seeker | List own Saved Jobs, newest saved first |
| PUT | `/jobs/:jobId/saved` | Job Seeker | Save a Published Job Posting (idempotent) |
| DELETE | `/jobs/:jobId/saved` | Job Seeker | Remove a Saved Job (idempotent) |

- `GET /saved-jobs` (query `page`, `limit`) → `200` list of `SavedJob` + `meta`. Closed Job Postings appear with `job.status: "closed"`; Removed Job Postings and deleted postings are omitted. Other roles → `403 FORBIDDEN`.
- `PUT /jobs/:jobId/saved` → `204 No Content` whether newly saved or already saved. Errors: `404 JOB_NOT_FOUND` if the posting is missing or not Published; `403 FORBIDDEN` for non-Job Seekers.
- `DELETE /jobs/:jobId/saved` → `204 No Content` whether or not it was saved, for any existing or previously saved posting. Does not reveal whether the posting exists. Other roles → `403 FORBIDDEN`.

### 3.7 Job Seeker Applications

All endpoints require role **Job Seeker**.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/jobs/:jobId/applications` | Apply to a Published Job Posting |
| GET | `/applications/me` | List own Applications (filter by `status`, paginated, newest first) |
| GET | `/applications/me/:id` | View own Application detail and history |
| POST | `/applications/me/:id/withdraw` | Withdraw own Application |
| GET | `/applications/me/:id/resume` | Download the Submitted Resume attached to own Application |

**POST `/jobs/:jobId/applications`**

```json
{ "coverNote": "I am excited about this role and would love to contribute to your team." }
```

- `coverNote` optional, max 1,500 characters; omitted/empty becomes `""`.
- `201 Created` with `{ "data": ApplicationDetail }`; initial status `submitted`; history has one entry by the Applicant; the Submitted Resume is a copy of the active Resume at submission time.
- Errors: `404 JOB_NOT_FOUND` (nonexistent or not Published), `409 RESUME_REQUIRED`, `409 ALREADY_APPLIED` (including after Withdrawn/Rejected), `422 VALIDATION_ERROR`, `403 FORBIDDEN`.

- `GET /applications/me` (query `status` optional enum, `page`, `limit`) → `200` list of `ApplicationSummary` + `meta`.
- `GET /applications/me/:id` → `200 { "data": ApplicationDetail }`. Errors: `403 FORBIDDEN` (not the Applicant), `404 APPLICATION_NOT_FOUND`.
- `POST /applications/me/:id/withdraw` → `200 { "data": ApplicationDetail }` with status `withdrawn` and an appended history entry by the Applicant. Allowed from `submitted`, `under_review`, `shortlisted`. Errors: `409 INVALID_STATUS_TRANSITION` (already terminal), `403 FORBIDDEN`, `404 APPLICATION_NOT_FOUND`.
- `GET /applications/me/:id/resume` → `200` PDF stream of the Submitted Resume (headers as in §3.2). Errors: `403 FORBIDDEN`, `404 APPLICATION_NOT_FOUND`, `404 RESUME_NOT_FOUND`.

### 3.8 Recruiter applicant management

All endpoints require role **Recruiter**; access is limited to Applications for Job Postings owned by the acting Recruiter.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/recruiter/stats` | Own dashboard counts: Job Postings by status and Applications by status |
| GET | `/recruiter/jobs/:jobId/applications` | List Applicants for one own Job Posting (filter by `status`, paginated, newest first) |
| GET | `/recruiter/applications/:id` | View full Application detail for an own Job Posting |
| PATCH | `/recruiter/applications/:id/status` | Move an Application to an allowed next status |
| GET | `/recruiter/applications/:id/resume` | Download the Submitted Resume for an own Job Posting |

**GET `/recruiter/stats`** → `200`:

```json
{
  "data": {
    "companyComplete": true,
    "jobs": { "draft": 1, "published": 3, "closed": 2, "removed": 0, "total": 6 },
    "applications": { "total": 18, "submitted": 6, "underReview": 4, "shortlisted": 3, "hired": 1, "rejected": 2, "withdrawn": 2 }
  }
}
```

Counts are scoped to the acting Recruiter's Job Postings (`recruiter` field on Applications). `companyComplete` is `false` when the Recruiter has not created a Company Profile.

- `GET /recruiter/jobs/:jobId/applications` (query `status` optional, `page`, `limit`) → `200` list of `{ id, job: { id, title }, applicant: { id, name, email }, status, createdAt, updatedAt }` + `meta`. Errors: `403 FORBIDDEN` (not job owner), `404 JOB_NOT_FOUND`, `422 VALIDATION_ERROR`.
- `GET /recruiter/applications/:id` → `200 { "data": RecruiterApplicationDetail }` with Applicant profile, Cover Note, Submitted Resume metadata, and Application History. Errors: `403 FORBIDDEN` (not the owning Recruiter), `404 APPLICATION_NOT_FOUND`.
- `PATCH /recruiter/applications/:id/status` — body `{ "status": "shortlisted" }` where target is one of `under_review`, `shortlisted`, `hired`, `rejected`. Allowed sources are in [Data Model §7.2](04-data-model.md#72-application-status) and [Requirements §4.3](02-requirements.md#43-application-status-lifecycle). Returns `200 { "data": RecruiterApplicationDetail }` with the new status and appended history entry. Errors: `422 VALIDATION_ERROR` (target not in the four allowed values), `409 INVALID_STATUS_TRANSITION` (illegal source → target, including any move from a terminal state), `403 FORBIDDEN`, `404 APPLICATION_NOT_FOUND`.
- `GET /recruiter/applications/:id/resume` → `200` PDF stream of the Submitted Resume. Errors: `403 FORBIDDEN`, `404 APPLICATION_NOT_FOUND`, `404 RESUME_NOT_FOUND`.

### 3.9 Administrator

All endpoints require role **Administrator**. No endpoint lets an Administrator change an Application Status, edit a profile, publish a Job Posting, or suspend an Administrator.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/admin/stats` | Platform statistics and 7-day activity counts |
| GET | `/admin/users` | List/search Users (filter by `role`, `status`; paginated) |
| GET | `/admin/users/:id` | User detail with profile or company context |
| PATCH | `/admin/users/:id/status` | Suspend or reactivate a non-Administrator account |
| GET | `/admin/jobs` | List/search all Job Postings (filter by `status`; paginated) |
| POST | `/admin/jobs/:id/remove` | Remove a Published or Closed Job Posting |
| POST | `/admin/jobs/:id/restore` | Restore a Removed Job Posting to Closed |
| GET | `/admin/applications` | List/search all Applications read-only |
| GET | `/admin/applications/:id` | Read-only Application detail |
| GET | `/admin/applications/:id/resume` | Download a Submitted Resume |

**GET `/admin/stats`** → `200`:

```json
{
  "data": {
    "users": { "jobSeekers": 42, "recruiters": 8, "admins": 1, "suspended": 2 },
    "jobs": { "draft": 3, "published": 12, "closed": 5, "removed": 1 },
    "applications": { "total": 120, "submitted": 40, "underReview": 20, "shortlisted": 15, "hired": 5, "rejected": 30, "withdrawn": 10 },
    "recent": { "usersLast7Days": 10, "jobsLast7Days": 4, "applicationsLast7Days": 22 }
  }
}
```

**Admin User DTOs**

- `AdminUserSummary`: `{ id, name, email, role, status, createdAt, companyName: String | null }` (`companyName` is present for Recruiters with a Company Profile).
- `AdminUserDetail`:
  - Job Seeker: `{ user: UserDTO, seekerProfile: SeekerProfileDTO | null }`
  - Recruiter: `{ user: UserDTO, company: CompanyDTO | null, jobCounts: { draft, published, closed, removed, total } }`
  - Administrator: `{ user: UserDTO }`

**GET `/admin/users`** — query `role` (optional), `status` (optional), `q` (optional, max 100, matches name/email case-insensitively), `page`, `limit`. Returns `200` list of `AdminUserSummary` + `meta`, newest first.

**GET `/admin/users/:id`** → `200 { "data": AdminUserDetail }`; `404 USER_NOT_FOUND`.

**PATCH `/admin/users/:id/status`** — body `{ "status": "suspended" }` or `{ "status": "active" }`.

```json
{ "data": { "user": { "id": "675b…", "name": "Meera Rao", "email": "meera@example.com", "role": "recruiter", "status": "suspended", "createdAt": "2026-12-01T10:00:00.000Z", "updatedAt": "2026-12-24T10:00:00.000Z" }, "jobsClosed": 3 } }
```

- Setting the current status is an idempotent no-op (`jobsClosed: 0`).
- Suspending a Recruiter closes all their Published Job Postings and reports the count in `jobsClosed`; reactivation does not reopen them.
- Errors: `404 USER_NOT_FOUND`, `409 CANNOT_SUSPEND_ADMIN` (target role is `admin` and requested status is `suspended`), `422 VALIDATION_ERROR`.

**Admin Job DTOs:** `AdminJobSummary` = `RecruiterJob` plus `recruiter: { id, name, email }`.

**GET `/admin/jobs`** — query `status` (optional), `q` (optional, max 100, matches Job title, company name, Recruiter name/email case-insensitively), `page`, `limit`. Returns `200` list of `AdminJobSummary` + `meta`, newest updated first.

**POST `/admin/jobs/:id/remove`** → `200 { "data": AdminJobSummary }` with `status: "removed"`. Allowed only from `published` or `closed`. Errors: `404 JOB_NOT_FOUND`, `409 INVALID_JOB_TRANSITION`.

**POST `/admin/jobs/:id/restore`** → `200 { "data": AdminJobSummary }` with `status: "closed"` and `closedAt` set to now. Allowed only from `removed`. Errors: `404 JOB_NOT_FOUND`, `409 INVALID_JOB_TRANSITION`.

**Admin Application DTOs:** `AdminApplicationSummary` = `{ id, job: { id, title, company: { id, name } }, applicant: { id, name, email }, recruiter: { id, name, email }, status, createdAt, updatedAt }`. `AdminApplicationDetail` has the same shape as `RecruiterApplicationDetail` (includes Applicant profile, Cover Note, Submitted Resume metadata, full Application History, and Recruiter summary).

- `GET /admin/applications` — query `status` (optional), `jobId` (optional ObjectId), `q` (optional, max 100, matches Applicant name/email), `page`, `limit`. Returns `200` list of `AdminApplicationSummary` + `meta`, newest first. Errors: `422 VALIDATION_ERROR`.
- `GET /admin/applications/:id` → `200 { "data": AdminApplicationDetail }`; `404 APPLICATION_NOT_FOUND`.
- `GET /admin/applications/:id/resume` → `200` PDF stream of the Submitted Resume; `404 APPLICATION_NOT_FOUND` or `404 RESUME_NOT_FOUND`.
- There is deliberately no endpoint to modify an Application as Administrator; such requests fall through to `404`/`405`.

### 3.10 Health

**GET `/health`** — Public. `200 { "data": { "status": "ok", "database": "connected" } }` when the API is running and MongoDB is connected; otherwise `503` with `{ "error": { "code": "SERVICE_UNAVAILABLE", "message": "Database unavailable" } }`. Not rate limited. The Phase 1 implementation adds `Cache-Control: no-store` and never exposes the connection string or database error details.

## 4. Error codes

All errors use the envelope in §1. Codes are stable identifiers; messages may be refined for clarity but never expose stack traces or secrets.

| HTTP | Code | When |
| --- | --- | --- |
| 400 | `MALFORMED_JSON` | Request body is not valid JSON |
| 400 | `UPLOAD_FAILED` | Multipart parsing/storage failed unexpectedly |
| 401 | `UNAUTHENTICATED` | Missing, invalid, or expired session cookie |
| 401 | `INVALID_CREDENTIALS` | Wrong email or password at sign-in |
| 403 | `FORBIDDEN` | Authenticated but role or ownership is insufficient |
| 403 | `ACCOUNT_SUSPENDED` | Correct credentials or valid cookie for a suspended account |
| 404 | `JOB_NOT_FOUND` | Job Posting missing, or not visible to the caller (public/non-owner/not Published) |
| 404 | `APPLICATION_NOT_FOUND` | Application missing or not accessible to the caller |
| 404 | `USER_NOT_FOUND` | User missing |
| 404 | `COMPANY_NOT_FOUND` | Company Profile missing |
| 404 | `RESUME_NOT_FOUND` | Resume metadata or stored file missing |
| 404 | `NOT_FOUND` | Unknown `/api/v1` route |
| 409 | `EMAIL_IN_USE` | Registration email already exists |
| 409 | `COMPANY_ALREADY_EXISTS` | Recruiter already owns a Company Profile |
| 409 | `COMPANY_NAME_TAKEN` | Another Company Profile uses the name (case-insensitive) |
| 409 | `COMPANY_REQUIRED` | Recruiter tries to create/publish/reopen a posting without a Company Profile |
| 409 | `JOB_REMOVED` | Recruiter tries to edit/publish/close/delete a Removed Job Posting |
| 409 | `INVALID_JOB_TRANSITION` | Job Posting action not allowed from its current status |
| 409 | `JOB_HAS_APPLICATIONS` | Attempt to delete a Closed posting that has Applications |
| 409 | `RESUME_REQUIRED` | Apply attempted without an active Resume |
| 409 | `ALREADY_APPLIED` | Application already exists for this Job Posting (including after Withdrawn/Rejected) |
| 409 | `INVALID_STATUS_TRANSITION` | Application Status move not allowed from its current status |
| 409 | `CANNOT_SUSPEND_ADMIN` | Attempt to suspend an Administrator account |
| 413 | `PAYLOAD_TOO_LARGE` | JSON request body exceeds the 100 KB limit |
| 413 | `FILE_TOO_LARGE` | Resume exceeds 5 MB or Multer limit |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | JSON endpoint called without `application/json` |
| 422 | `VALIDATION_ERROR` | Zod/input validation failure; includes `details` |
| 422 | `INVALID_FILE_TYPE` | Upload is not a valid PDF (type, extension, or signature) |
| 429 | `RATE_LIMITED` | Rate limit exceeded; includes `Retry-After` header |
| 500 | `INTERNAL_ERROR` | Unexpected server error (details logged server-side only) |
| 503 | `SERVICE_UNAVAILABLE` | Health check cannot reach MongoDB |

Example error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the highlighted fields.",
    "details": [
      { "field": "email", "message": "Enter a valid email address." },
      { "field": "password", "message": "Password must be at least 8 characters." }
    ]
  }
}
```

## 5. Versioning and change discipline

- `/api/v1` is the only version in the MVP. Additive fields and new optional query parameters are non-breaking; removing/renaming fields or changing semantics requires a new version.
- Any endpoint, payload, status-code, or DTO change is made in this document in the same phase as the code and tests.
- Frontend and backend both depend on the DTO field names in §2; tests assert them so drift is caught in Phase 8.

