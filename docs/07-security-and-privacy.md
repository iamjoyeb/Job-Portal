# 07 · Security & Privacy

| Field | Value |
| --- | --- |
| Status | Draft for review — Phase 0 baseline |
| Version | 0.1.0 |
| Last updated | 2026-12-24 |
| Related | [Requirements](02-requirements.md), [Architecture](03-architecture.md), [API Specification](05-api-specification.md), [ADR-0002](adr/0002-http-only-cookie-jwt-sessions.md), [ADR-0003](adr/0003-local-disk-resume-storage.md) |

## 1. Objectives, scope, and trust boundaries

**Objectives:** protect account credentials and sessions; keep resume and profile data private; preserve the integrity of Job Postings, Applications, and Application History; enforce role/ownership boundaries on every request; keep the demo available and recoverable; avoid storing or logging more data than needed.

**In scope:** React client, Express API, MongoDB data, local resume files, seed scripts, configuration, HTTP security headers, and deployment settings documented in this repository. **Out of scope:** the hosting provider's physical/network security, MongoDB Atlas infrastructure, operating-system hardening, and third-party package internals beyond version hygiene.

| Boundary | Trust level | Rules |
| --- | --- | --- |
| Browser / client | Untrusted | All input is untrusted; hidden UI is not a security control; no secrets in client code |
| Express API | Trusted code, public entry point | Authenticates, authorizes, validates, applies rate limits, and owns all business rules |
| MongoDB | Private | Not publicly reachable; least-privilege credentials; no user-controlled raw queries |
| Resume files | Private | Outside the static web root; no public URLs; streamed only after authorization |
| Environment / secrets | Restricted | `.env` never committed; only server and seed scripts read secrets |

**Data classification**

| Class | Examples | Handling |
| --- | --- | --- |
| Public | Published Job Postings, Company Profile details, Home/Jobs pages | Safe to show publicly; job postings are still validated to prevent injected content |
| Internal | Draft/Closed/Removed Job Postings, aggregate statistics, server logs | Visible only to the owning Recruiter or Administrator as specified |
| Sensitive PII | Emails, profiles, resumes, cover notes, Applications, Application History | Access limited by role/ownership; never logged or returned in errors; downloads are `no-store` |
| Secrets | Password hashes, `JWT_SECRET`, `MONGODB_URI`, admin seed credentials, environment files | Never sent to clients, logged, or committed; hashes are never serialized |

## 2. Authentication

- **Registration:** public roles are `job_seeker` and `recruiter` only. `role: "admin"` must be rejected with `422`, never silently downgraded. Email is trimmed, lowercased, validated, and unique.
- **Password policy:** 8–72 characters with at least one letter and one digit. The server checks bcrypt's effective 72-byte limit and rejects longer inputs. Passwords are never trimmed or logged.
- **Hashing:** bcrypt cost 12 in development/production (lower cost only when `NODE_ENV=test`). `passwordHash` uses `select: false`, and every response uses explicit DTO mapping so the hash cannot leak through a generic document response.
- **Sign-in:** lookup by normalized email; compare with bcrypt even when the account is missing (compare against a dummy hash) to reduce timing differences; return one generic `401 INVALID_CREDENTIALS` message for wrong email or password. Only after a correct password does a suspended account receive `403 ACCOUNT_SUSPENDED`.
- **JWT:** HS256 signed with `JWT_SECRET` (at least 32 random bytes, supplied via environment, never defaulted). Claims are minimal: `sub` (User ID), `iat`, `exp` (default 1 day). The role and account status are **not trusted from the token**; `requireAuth` loads the User from MongoDB on every request and uses the current database values.
- **Administrator bootstrap:** no public admin registration. An idempotent seed script reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from the environment, requires a strong password (at least 12 characters with mixed case and a number), creates the account only if missing, and leaves an existing account unchanged. Seed credentials are never committed.
- **No credential recovery in MVP:** email verification, password reset, and MFA are out of scope; this is a documented limitation, not an oversight.

## 3. Sessions, CSRF, and CORS

- **Cookie:** `jobconnect_token` is set with `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` when `NODE_ENV=production`, and `Max-Age` matching JWT expiry. JavaScript cannot read it; the client learns session state only from `/auth/me`. No tokens are stored in `localStorage` or `sessionStorage`.
- **Same-origin deployment:** development uses Vite's `/api` proxy; production serves the SPA and API from the same Express origin. This keeps cookies first-party and removes cross-origin CORS complexity.
- **CSRF baseline:** `SameSite=Lax` prevents the cookie from riding on cross-site POST/PUT/PATCH/DELETE requests; state-changing endpoints that carry a JSON body require `Content-Type: application/json` and reject form-encoded bodies with `415`. CORS is disabled by default, so browsers block cross-origin reads/writes. Together these provide baseline CSRF protection without a token for the supported topology.
- **If topology changes:** splitting client and API onto different origins is not supported by default. It requires `SameSite=None; Secure`, an explicit credentialed CORS allowlist, and a CSRF token (double-submit or synchronizer) — a new ADR and security review are required.
- **Logout and revocation:** logout clears the cookie. There is no server-side session store or token blocklist, so a copied token remains valid until expiry. Account suspension takes effect immediately because every authenticated request checks the User's current status in MongoDB.
- **Expired/invalid/tampered cookies:** treated as unauthenticated (`401`); the client clears auth state when a protected call returns `401` and uses a safe `next` path that starts with a single `/`.

## 4. Authorization matrix

Legend: ✓ allowed; — denied (`403` or `404` depending on resource visibility); **Own** = only resources owned by the acting User; **Job's Recruiter** = Recruiter who owns the Job Posting the Application belongs to.

| Action | Guest | Job Seeker | Recruiter | Administrator |
| --- | --- | --- | --- | --- |
| Browse/view Published Job Postings | ✓ | ✓ | ✓ | ✓ |
| Save/unsave a Job Posting | — | ✓ (Published only) | — | — |
| Apply to a Job Posting | — | ✓ (active Resume required) | — | — |
| View own Applications / history / Submitted Resume | — | ✓ Own | — | — |
| Withdraw an Application | — | ✓ Own, allowed statuses | — | — |
| View/edit own profile and active Resume | — | ✓ Own | — | — |
| Create/update Company Profile | — | — | ✓ Own | — |
| Create/edit/publish/close/delete Job Postings | — | — | ✓ Own | — |
| List applicants, view detail/history, download Submitted Resume | — | — | ✓ Job's Recruiter | ✓ Read-only |
| Change Application Status | — | — | ✓ Job's Recruiter, legal transitions | — |
| Platform statistics | — | — | — | ✓ |
| List/search/view Users; suspend/reactivate non-Admins | — | — | — | ✓ |
| Remove/restore Job Postings | — | — | — | ✓ |
| Public admin registration | — | — | — | Never |

**Enforcement rules**

- `requireAuth` resolves the actor from the cookie; `requireRole` checks the database role before the controller runs. Modules receive the actor ID from `req.user.id` only — never from `req.body`, `req.query`, or `req.params`.
- Ownership checks happen inside module operations: Recruiter job operations compare `job.postedBy`; application access compares `application.recruiter` or `application.applicant`; profile/resume access uses the session User ID.
- Public job endpoints query `status: "published"` explicitly; non-published postings are indistinguishable from missing ones (`404`).
- Return `403 FORBIDDEN` for authenticated role/ownership failures; avoid leaking whether a resource exists where that matters (public job detail returns `404`). Tests explicitly attempt vertical privilege escalation (role changes) and horizontal access (another User's resource IDs).
- Mass assignment is prevented by Zod-whitelisted writes and explicit field picks; Mongoose documents are never passed directly from `req.body`.

## 5. Input validation and injection prevention

- **Zod at every edge:** params, query, and body schemas validate types, enums, lengths, ranges, URL protocols, and array limits from the Data Model. Validation runs before controllers execute; unknown keys are stripped.
- **No raw query injection:** queries are built with typed values through Mongoose; `$`-prefixed and dotted keys from parsed input are not passed into query objects. Never use `$where`, `eval`, or string-concatenated MongoDB operators.
- **Regex safety:** keyword search is trimmed, limited to 100 characters, and escaped with a shared `escapeRegex` helper. User input is never compiled directly as a regular expression. Regex filters use simple anchored or escaped patterns over indexed/small collections.
- **ObjectIds:** path IDs are validated as 24-hex ObjectIds; malformed path IDs are treated as not found. Query IDs are validated with Zod (`422`).
- **Body limits:** JSON bodies limited to 100 KB; multipart uploads limited to one file of 5 MB. Oversized payloads are rejected early (`413`).
- **HTML/XSS:** React escapes all interpolated text. Job descriptions, summaries, cover notes, names, and company fields render as plain text (preserved whitespace), never via `dangerouslySetInnerHTML`. Links supplied as website/LinkedIn values must pass `http(s)` URL validation and render with `rel="noopener noreferrer"` and `target="_blank"`; `javascript:` and `data:` URLs are rejected.
- **Prototype pollution:** only Zod-parsed plain objects are used; deep merges of raw request bodies are avoided.
- **Error messages:** validation messages are user-facing and do not echo full sensitive inputs (e.g., never echo a password). Unexpected exceptions return a generic `500 INTERNAL_ERROR`.

## 6. File upload and download security

- **Upload:** `POST /profile/resume` accepts exactly one file in field `resume`, only for Job Seekers. Multer uses memory storage with `limits: { fileSize: 5 MB, files: 1 }`. The module verifies MIME `application/pdf`, `.pdf` extension, and the `%PDF-` signature; all three must agree. Empty files are rejected.
- **Storage:** the `ResumeStorage` adapter writes files under `UPLOAD_DIR` with UUID-generated `.pdf` names. User-supplied filenames never become paths. The directory is outside any static root, not web-served, owner-readable only, and gitignored.
- **Downloads:** only through the four authorized endpoints (`/profile/resume`, `/applications/me/:id/resume`, `/recruiter/applications/:id/resume`, `/admin/applications/:id/resume`). Responses set `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="…"` (CR/LF stripped, ASCII-safe fallback), `X-Content-Type-Options: nosniff`, and `Cache-Control: private, no-store`. Missing files return `404 RESUME_NOT_FOUND` without exposing paths.
- **Consistency and cleanup:** replacing a Resume writes the new file, updates the profile, then deletes the old file only when no Application references it. Failed updates best-effort remove the newly written file. Deleted or failed uploads never leave publicly reachable artifacts.
- **Limits of the MVP:** files are not malware-scanned and there is no image/document preview (always download as attachment). A production system should add object storage, malware scanning, and signed short-lived URLs.

## 7. Secrets, configuration, and dependencies

- `.env` files are gitignored; `.env.example` contains only placeholder values and documents every variable. `server/src/config/env.js` validates required variables at startup and exits non-zero if missing/weak (for example, a short `JWT_SECRET` or missing `MONGODB_URI`).
- The client exposes only `VITE_*` values, and none are secrets (the MVP needs no client secrets at all).
- Production `JWT_SECRET` is generated with a cryptographically secure random source (e.g., 32+ random bytes hex) and rotated if exposure is suspected; changing it invalidates all sessions.
- MongoDB credentials use a dedicated least-privilege database user (read/write on the project database only). Atlas network access is restricted to the hosting service where practical.
- `package-lock.json` files are committed; `npm audit` is run at phase gates and before release. Dependencies are added deliberately and removed when unused. No remote scripts or untrusted CDNs run in the browser.

## 8. Headers, transport, and browser protections

- **Transport:** production runs behind HTTPS only; HTTP requests redirect to HTTPS at the platform/proxy. `Strict-Transport-Security` is enabled in production with a conservative max-age (e.g., 180 days, expanded once verified).
- **Helmet** sets baseline headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin`, `X-Powered-By` removed, and a Content-Security-Policy.
- **CSP baseline (same-origin deployment):** `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests` (production). `'unsafe-inline'` for styles is needed by React inline style attributes/Framer Motion and is reviewed in Phase 8; no inline scripts, `eval`, or remote fonts are allowed. Vite's dev server needs a relaxed development-only policy.
- **Permissions-Policy** restricts unused features (camera, microphone, geolocation) to none.
- **Caching:** HTML shell and API responses are not cached with sensitive data; authenticated API responses use `Cache-Control: no-store` where appropriate (profile, applications, admin). Resume downloads are `private, no-store`. Hashed static assets may be cached long-term.
- **No sensitive data in URLs:** tokens, emails, resumes, and application details are not placed in query strings. The `next` redirect parameter is a same-app path only.

## 9. Logging and error handling

- Log one structured line per request with method, normalized route path (no query secrets), status, duration, request ID, and error code when applicable. Never log request bodies, cookies, `Authorization` headers, passwords, tokens, resume metadata contents, cover notes, or file bytes.
- Administrator actions (suspend/reactivate User, remove/restore Job Posting) and authentication events (successful login, failed login count, logout) emit structured log lines with actor ID, action, target ID, and outcome, without PII. Application History in MongoDB is the domain audit trail for hiring decisions.
- Unexpected errors are logged with stack traces **server-side only**; clients receive `500 INTERNAL_ERROR` with a generic message. Known errors (`AppError`, Zod, Multer, Mongoose duplicate/cast) map to the documented codes and statuses.
- `NODE_ENV=production` disables verbose error output. The health endpoint reveals only `status` and `database: connected|disconnected`, no versions, connection strings, or environment details.
- Logs rotate or are retained per hosting platform; the MVP does not ship a log aggregation service.

## 10. Privacy and data lifecycle

| Data | Why collected | Who can access | Lifecycle in MVP |
| --- | --- | --- | --- |
| Account: name, email, password hash, role, status | Authentication and role-based access | Owner; Administrator (no hashes); Recruiter sees Applicant name/email for Applications to own postings | Until account or database is removed; no self-delete UI |
| SeekerProfile: phone, location, headline, summary, skills, education, experience, links | Applicant evaluation | Owner; Recruiters for Applications to their postings; Administrator read-only in User detail | Editable by owner; retained while account exists |
| Active Resume file + metadata | Job application | Owner; Recruiters/Administrator via Submitted Resume copies | Private file; old files retained while referenced by any Application |
| Application: Cover Note, Submitted Resume, status, history | Hiring workflow and tracking | Owner; Recruiter who owns the Job Posting; Administrator read-only | Retained while Application exists; no delete endpoint |
| Company Profile | Presenting the employer on Job Postings | Owner; Administrator; public fields shown on Published Job Postings | Updated by owner; retained while account exists |
| Saved Jobs | Job Seeker's revisit list | Owner | Removed on unsave or when the Job Posting is deleted |
| Server logs | Security and operations | Operators/hosting | Short platform retention; no PII or secrets |

**Privacy commitments**

- Collect only what the workflows need. Do not add birthday, photo, government ID, exact address, salary history, or demographic fields without an explicit privacy review.
- Job Seeker profiles and Resumes are never publicly listed, indexed, or searchable. Only Published Job Postings and Company Profile details inside them are public. A `robots.txt` discourages crawling of signed-in routes as defense in depth, but real protection is server-side authentication.
- No third-party analytics, advertising pixels, session recording, or tracking scripts are included.
- Data is not sold or shared with third parties. Demo/seed data is fictitious and clearly labelled.
- **Retention/deletion:** the MVP has no account deletion or data-export workflow. Records persist until an operator removes them from MongoDB and the upload directory. For a real production launch, define retention periods, a verified deletion workflow (including unreferenced resume files), and a privacy notice before collecting real user data.
- **Backups:** operators are responsible for database and upload-directory backups; backups inherit the same access controls and must not be committed or shared.

## 11. OWASP Top 10 mapping

| Risk (2021) | Controls in this project |
| --- | --- |
| A01 Broken Access Control | Server-side `requireAuth` + `requireRole`, ownership checks in every module, public-only-published queries, deny-by-default admin endpoints, IDOR/privilege tests, non-writable ownership fields |
| A02 Cryptographic Failures | bcrypt cost 12, HTTPS + HSTS in production, `Secure`/`HttpOnly` cookie, strong random JWT secret from env, no secrets in client or VCS |
| A03 Injection | Zod schemas, Mongoose typed queries, escaped regex keywords, no raw operators/`$where`, React escaping, plain-text rendering, validated `http(s)` URLs |
| A04 Insecure Design | Explicit role matrix, Job/Application state machines, snapshot/retention rules, delete and suspension rules, ADRs for security-relevant decisions |
| A05 Security Misconfiguration | Helmet headers/CSP, `NODE_ENV` behavior, env validation at boot, no default admin password, no stack traces to clients, no directory listing |
| A06 Vulnerable & Outdated Components | Committed lockfiles, `npm audit` at gates, deliberate dependency additions, current LTS runtime |
| A07 Identification & Authentication Failures | Password policy, bcrypt, generic login errors, rate limiting, DB status/role check per request, tampered/expired token rejection, no public admin signup |
| A08 Software & Data Integrity Failures | No dynamic code execution or untrusted CDNs, validated uploads stored outside web root, immutable Submitted Resume and history, lockfiles |
| A09 Logging & Monitoring Failures | Structured request/auth/admin logs without secrets, health endpoint, documented incident/response basics in Phase 8 |
| A10 Server-Side Request Forgery | Server never fetches user-supplied URLs; company website/portfolio links are validated strings rendered only as client-side links |

## 12. Known limitations and future hardening

This is an academic MVP, not a production-certified system. Known gaps to state in the final report:

- No email verification, password reset, MFA, OAuth, or refresh-token rotation.
- Logout clears the cookie but does not revoke an already copied JWT before its 1-day expiry; there is no token blocklist. Shorten expiry or add a session store for production.
- Rate limiting is IP-based in memory (single process); a distributed deployment needs a shared store (e.g., Redis) and per-account throttling.
- Resume files are not malware-scanned; storage is local disk, so production requires object storage, scanning, and backups.
- No database-level encryption beyond Atlas defaults/TLS; sensitive fields are protected by access control, not field-level encryption.
- No persistent security audit log beyond Application History and platform logs; no intrusion detection, WAF, or alerting.
- No account deletion/export, cookie consent, privacy policy, or data processing agreement.
- No automated dependency/SBOM pipeline or penetration test; manual security checklist and API tests are required in Phase 8.

## 13. Security acceptance checklist (Phase 8 gate)

- [ ] Registering with `role: "admin"` is rejected; no public route or UI creates Administrators.
- [ ] Password hashes never appear in API responses, logs, or client bundles; login errors are generic.
- [ ] Tampered, expired, and missing cookies return `401`; a suspended User's still-valid cookie returns `403` on protected calls.
- [ ] Every role/ownership combination in §4 is covered by API tests, including cross-Recruiter and cross-Job-Seeker ID attempts.
- [ ] Mass-assignment attempts (`role`, `status`, `postedBy`, `company`, `recruiter`, `applicant`, `resume`, `statusHistory`, `viewer`) do not change protected fields.
- [ ] Search with regex metacharacters (`(a+)+$`, `.*`, `[`) is treated literally and remains fast.
- [ ] XSS payloads in name, headline, summary, cover note, job text, and company fields render as inert text.
- [ ] Upload tests cover fake `.pdf` (wrong signature), `.exe` renamed `.pdf`, wrong MIME, empty file, >5 MB file, multiple files, and unauthorized download attempts.
- [ ] Downloads send `Content-Disposition: attachment`, `nosniff`, and `no-store`; upload files are not reachable via `/uploads/...` or `/api/...` static paths.
- [ ] Oversized JSON (`>100 KB`) and invalid JSON return clean `413`/`400` errors.
- [ ] `.env`, `server/uploads/`, `node_modules`, and build outputs are ignored by Git; `.env.example` contains only placeholders.
- [ ] Admin seed script refuses weak passwords and is idempotent.
- [ ] Rate limits return `429` with `Retry-After`; security headers are present in production mode; no stack traces leak in production responses.
- [ ] `npm audit` shows no unresolved high/critical issues, or each exception is documented with rationale.

