# 09 · Roadmap & Phases

| Field | Value |
| --- | --- |
| Status | Phase 0 complete (baseline adopted); Phase 1 in review — foundation built, visual direction awaiting owner approval; Phases 2–8 not started |
| Version | 0.1.1 |
| Last updated | 2026-12-24 |
| Related | [Requirements](02-requirements.md), [Architecture](03-architecture.md), [Testing Strategy](08-testing-strategy.md), [Setup & Deployment](10-setup-and-deployment.md) |

## 1. How phases work

- **One phase at a time.** A phase starts only after the previous phase's exit gate is accepted. We do not mix work from future phases into the current one.
- **Every phase is demonstrable.** Each ends with something runnable (or, for Phase 0, reviewable) and a short verification script.
- **Exit before advance.** At each phase end I will report: what was built, files changed, exact commands to run, tests/checks with results, decisions made, known issues, and what is next. You confirm before the next phase.
- **Docs move with code.** If behavior or contracts change, the relevant docs/ADR are updated in the same phase.
- **Scope changes are explicit.** New ideas go to a "Later / out of scope" list (§7). A new Must requirement must replace or defer something of similar size.
- **Status values:** `Not started` · `In progress` · `In review` (delivered, awaiting your check) · `Complete` (exit gate accepted) · `Blocked` (waiting on a decision or external factor).

## 2. Progress tracker

| Phase | Name | Status | Key outcome |
| --- | --- | --- | --- |
| 0 | Documentation & alignment | **Complete** | This document set; baseline adopted for Phase 1 (assumptions A1–A12 carried forward for owner confirmation) |
| 1 | Foundation & visual direction | **In review** | Runnable client + server skeleton, tooling, and tests built; visual-direction proposal awaiting owner approval (`DESIGN.md` pending) |
| 2 | Authentication & access control | Not started | Register / sign in / sign out, sessions, role guards, seeded Admin |
| 3 | Profiles, resume & company | Not started | Job Seeker profile + PDF Resume, Recruiter Company Profile |
| 4 | Job Posting lifecycle | Not started | Recruiter CRUD/publish/close/reopen/delete + public job pages |
| 5 | Discovery, Saved Jobs & Job Seeker dashboard | Not started | Search, filters, URL state, Saved Jobs, Job Seeker dashboard |
| 6 | Applications workflow | Not started | Apply / track / withdraw; Recruiter review, statuses, dashboard |
| 7 | Administrator dashboard & oversight | Not started | Stats, user suspension, job moderation, read-only applications |
| 8 | Hardening, testing, deployment & handover | Not started | Full test pass, audits, demo seed, deployment, final docs |

## 3. Phase 0 — Documentation & alignment

**Goal:** agree on what we are building, its rules, and how we will verify it before writing application code.

**Delivered:** README, PRODUCT.md, GLOSSARY.md, proposal baseline, requirements, architecture, data model, API specification, UI/UX specification, security & privacy, testing strategy, roadmap, setup & deployment plan, and four ADRs.

**Exit gate**

- You approve this document set (or request edits and they are applied).
- You confirm or change assumptions **A1–A12** in [Requirements §10](02-requirements.md#10-assumptions-to-confirm).
- If needed, the type-language choice (JavaScript ESM vs TypeScript) is confirmed for Phase 1.
- You explicitly say to start Phase 1.

## 4. Phase plans

### Phase 1 — Foundation & visual direction

**Goal:** a clean, runnable skeleton with tooling and an approved visual direction, with no domain features yet.

**Build**

- Initialize Git (the folder is not a repository yet), `.gitignore` for `node_modules`, `.env`, uploads, build outputs, coverage, and OS/editor files; branch convention and initial commit.
- Server: Express ESM app split into `app.js` / `server.js`; Zod-validated environment config; MongoDB connection helper; `/api/v1/health`; 404/error middleware skeleton; security/rate-limit/body-limit baseline; Vitest + Supertest setup and config tests.
- Client: Vite + React scaffold; Tailwind configured with design tokens; React Router base routes; providers and base layout; Home scaffold, Forbidden, Not Found; Axios instance; Vite `/api` proxy; Vitest + React Testing Library smoke test; lint/format scripts.
- Run visual-direction discovery (impeccable shape/new-work), confirm the direction with you, write `DESIGN.md`, implement tokens, and establish base primitives (`Button`, `Input`, `EmptyState`, focus styles, toast foundation).
- Update README with real setup/run commands.

**Demo / verification:** install and run client + server; health endpoint returns OK; home scaffold renders at 360 px and desktop with tokens; `lint`, builds, and tests pass; `DESIGN.md` reviewed; no secrets tracked.

**Explicitly not in Phase 1:** User model, login/register, domain collections, job data, uploads.

**Exit gate:** both apps run from documented commands; tests/lint/build pass; `DESIGN.md` approved; docs updated; demo shown.

**Delivery status (24 Dec 2026): In review — foundation built; exit gate not yet fully met.**

- Done: Git repository (`main` = Phase 0 baseline `285d8d4`; work on `phase/1-foundation`), ignore/config files, Express API foundation (Zod env validation, Mongoose connection helper, `/api/v1/health`, centralized 404/error envelopes, Helmet/CSP, rate limits, JSON body limit, trust-proxy handling, production SPA static serving), React/Vite/Tailwind client foundation (routes `/`, `/forbidden`, `/not-found`, unknown → Not Found; Axios instance; `PublicLayout`; `Button`/`Input`/`EmptyState`/Toast foundations; provisional neutral Home scaffold), root orchestration scripts, and README/docs updates.
- Verified: server 6 files / 46 tests, client 3 files / 18 tests, lint, Prettier, production build, and headless Edge checks at 360/390/768/1024/1440 px (no overflow, 0 console errors, axe-core 0 violations) — see [Testing §5.1](08-testing-strategy.md#51-phase-1-verification-results-24-dec-2026).
- Open before the exit gate is accepted:
  1. Owner explicitly approves the visual direction; then `DESIGN.md` is written, final tokens/typography/components are implemented (replacing the provisional neutral tokens), and checks are rerun.
  2. Live MongoDB-backed `/api/v1/health` `200` is confirmed on a machine with MongoDB/Atlas (not verifiable on the build machine; behaviour up to the DB-status boundary was tested with automated tests and a stub).
  3. Owner accepts the Phase 1 exit gate.
- Scope guard honoured: no User model, auth, domain collections, job data, or uploads were added.

### Phase 2 — Authentication & access control

**Goal:** secure accounts and role-aware navigation.

**Build**

- `User` model; `auth` module (register, login, logout, getSession) with bcrypt, JWT HTTP-only cookie, rate limits, generic credential errors, suspended-account checks, admin-role rejection at registration.
- `requireAuth` (fresh DB lookup), `requireRole`, error mapping for auth codes; optional-auth helper for public job detail viewer later.
- Idempotent `seedAdmin` script; no public Admin registration.
- Client: `AuthContext`, Sign in / Create account pages, guest/protected routes, role landing shells (`/dashboard`, `/recruiter`, `/admin` placeholders), account menu, sign-out, redirects with safe `next`, Forbidden page.
- API + component tests for auth, guards, rate limiting, seed script.

**Demo / verification:** register Job Seeker and Recruiter; sign out/in; refresh keeps session; seeded Admin signs in; protected routes redirect correctly; wrong role gets Forbidden; session cookie is HTTP-only.

**Exit gate:** auth tests pass (including admin-role rejection, suspended login, rate limit); manual flows verified; security checklist items for auth complete.

### Phase 3 — Profiles, resume & company

**Goal:** Job Seekers can present themselves and upload a Resume; Recruiters can create their Company Profile.

**Build**

- `SeekerProfile` model and `profiles` module: profile get/update/validation, active Resume upload/replace/download with Multer memory storage, PDF checks, private local storage adapter, retention of referenced old resumes.
- `CompanyProfile` model and `companies` module: one per Recruiter, case-insensitive unique name, create/read/update; `requireForRecruiter` for later job use.
- Client: Profile page (all sections + repeatable rows + tag input + resume card), Company Profile onboarding/edit, onboarding prompts on role dashboards, file upload feedback, unsaved-changes guard.
- Update `/auth/me` flags (`hasResume`, `hasCompany`) and tests for profile, upload, retention, company uniqueness, ownership.

**Demo / verification:** Job Seeker edits profile and uploads a PDF, sees metadata, downloads it; invalid/fake/oversized files rejected with clear messages; Recruiter creates Company Profile; duplicate/other-case company name rejected.

**Exit gate:** tests pass; resume cannot be fetched without authorization; resume replacement retention behavior verified; responsive/keyboard checks pass on both forms.

### Phase 4 — Job Posting lifecycle

**Goal:** Recruiters can create and manage Job Postings; Published jobs are publicly readable.

**Build**

- `JobPosting` model and `jobs` module: validation, company requirement, ownership, create as Draft/Published, edit, publish, close, reopen, delete rules, public list/detail queries, admin moderation operations (exposed later in Phase 7).
- Public `GET /jobs` (basic listing with pagination) and `GET /jobs/:id`; Recruiter endpoints for list/get/create/update/publish/close/delete; Application checks are stubbed behind module rules for later phases.
- Client: Recruiter Job postings page with status filter and state-based actions; Create/Edit Job form with all sections, salary toggle, validation, draft/publish flows, removed read-only state; public Jobs list and Job detail (read-only for now; Save/Apply arrive in Phases 5–6); updated Home latest jobs if ready.
- API tests for lifecycle, ownership, deletion, public visibility, validation; component tests for job form/status actions.

**Demo / verification:** Recruiter without a company is redirected to onboarding; creates Draft, publishes, views public page, closes (disappears from public), reopens, tests delete rules; another Recruiter cannot access it.

**Exit gate:** lifecycle tests complete; public pages never expose non-published postings; lint/build/tests pass; a11y smoke checks on new forms.

### Phase 5 — Discovery, Saved Jobs & Job Seeker dashboard

**Goal:** Job Seekers can find roles, save them, and land on a useful dashboard.

**Build**

- Complete public job search in `jobs`: keyword (title/description/skills/company name), location, employment type, work mode, experience level, category, sort, pagination; escaped regex; filters combined with AND.
- `SavedJob` model and `saved-jobs` module: idempotent save/remove, list with closed/removed handling, cascade cleanup added to Job Posting deletion; `viewer` state added to public Job detail for Job Seekers.
- Client: Home final layout with hero search and latest jobs; Jobs page with URL-backed filters, chips, clear-all, pagination, mobile filter sheet, skeletons/empty/error states; Job detail visual finish with the live Save action for Job Seekers (the Apply action arrives in Phase 6); Saved Jobs page; Job Seeker dashboard (onboarding checklist, counts, recent applications placeholder/latest jobs).
- Tests for search/filter/sort/pagination/regex safety, saved-job invariants and cascades, URL sync, filter sheet.

**Demo / verification:** search and combine filters, copy URL and reload (state restored), clear filters, save/unsave; close a saved job and see it Closed without Apply; complete a profile/resume and see onboarding checks change.

**Exit gate:** search/saved tests pass; URL/back-forward behavior works; mobile filters and keyboard navigation verified; no public non-published data leaks.

### Phase 6 — Applications workflow

**Goal:** the core hiring loop works end to end: apply, track, review, decide, withdraw.

**Build**

- `Application` model and `applications` module: apply gates, Submitted Resume snapshot, Cover Note, initial history, duplicate guard, withdraw rules, status state machine with conditional atomic update, Applicant/Recruiter/Admin-scoped queries and resume downloads; Recruiter stats endpoint; job deletion now also enforces `JOB_HAS_APPLICATIONS`.
- Client: Apply dialog on Job detail (resume summary, cover note, no-resume guidance, duplicate/closed handling); My Applications list/detail with timeline and withdraw confirmation; Recruiter dashboard with stats and latest postings; Applicants list per job; Applicant detail with profile, cover note, resume download, history, and allowed status actions with terminal confirmations.
- Tests: all critical scenarios T-APP-01…06, T-ADMIN? (admin parts later), transition matrix, concurrency, cross-role ownership, component tests, first Playwright specs.

**Demo / verification:** Job Seeker without Resume is blocked and guided to upload; applies once; duplicate blocked; Recruiter sees Applicant, downloads Submitted Resume, moves Submitted → Under review → Shortlisted → Hired; Job Seeker sees history; second Job Seeker withdraws and cannot reapply; replacing Resume does not alter an earlier Application's Submitted Resume.

**Exit gate:** all application tests pass; full lifecycle demo succeeds; no status can skip into a terminal state illegally; resume access checks pass.

### Phase 7 — Administrator dashboard & oversight

**Goal:** the Administrator can observe and control the platform without altering hiring decisions.

**Build**

- `admin` module: stats aggregation, user list/search/filter/detail, suspend/reactivate with Recruiter job-closing orchestration, job list/search/remove/restore, read-only applications list/detail/resume access.
- Client: Admin Overview with stat cards and text-labelled breakdowns; Users list/detail with suspend/reactivate confirmations; Jobs page with remove/restore and filters; Applications list/detail read-only with resume download; job-filter link from Admin Jobs to Applications.
- Tests: T-ADMIN-01…03, recruiter suspension side effects, pagination/filtering, read-only enforcement, component smoke tests.

**Demo / verification:** dashboard counts match seeded/created data; suspending a Recruiter closes their published jobs (`jobsClosed` shown) and blocks login; reactivating does not republish; remove/restore job works and hides/returns it appropriately; Admin can read an Application and download its Submitted Resume but sees no status controls.

**Exit gate:** admin tests pass; no admin endpoint changes applications/profiles; unauthorized roles blocked; responsive/admin tables usable on mobile.

### Phase 8 — Hardening, testing, deployment & handover

**Goal:** release-quality MVP with evidence, reproducible setup, and demo materials.

**Build / complete**

- Full test pass: backend unit + integration, frontend components, Playwright journeys; fix S1/S2 and as many S3 as feasible; record results.
- Security checklist from [Security §13](07-security-and-privacy.md#13-security-acceptance-checklist-phase-8-gate); production-mode header/cookie/error-leak checks; `npm audit`.
- Accessibility audit (axe, keyboard, screen-reader smoke) and performance pass (Lighthouse targets, API p95 measurement on demo data); fix findings, document deviations.
- Cross-browser and responsive pass; final empty/loading/error/copy polish; reduced-motion verification.
- Demo seed script: fictitious Admin-configured Recruiters/Companies, Job Seekers with PDFs, Jobs in several states, Applications across statuses, Saved Jobs — clearly labelled sample data; safe to rerun in a non-production database.
- Deployment: build/start configuration for a single Node service + persistent upload disk + MongoDB Atlas; production env checklist; deploy and smoke-test; document free-tier storage caveats.
- Documentation: final README quick start, API/data/UI/security/testing docs consistent with implementation, ADRs current, known limitations, demo script, final-report/viva talking points.
- Tag release `v1.0.0` and close all phase statuses.

**Demo / verification:** fresh clone → follow README → seed demo → run tests → open app → execute the three role journeys; production URL health check passes and a resume upload survives a restart (persistent disk).

**Exit gate:** [Testing §10 release gate](08-testing-strategy.md#10-phase-8-release-gate) complete; deployment verified; owner accepts final demo.

## 5. Indicative 8-week schedule

Effort is indicative, not a commitment; compress or stretch to the internship calendar. Each week assumes part-time project work and ends with a phase check-in.

| Week | Focus | Milestone |
| --- | --- | --- |
| 1 | Phase 0 approval + Phase 1 | Foundation runs; `DESIGN.md` approved |
| 2 | Phase 2 | Auth + roles + admin seed working |
| 3 | Phase 3 | Profiles, resume upload, company profile done |
| 4 | Phase 4 | Recruiter job management + public job pages done |
| 5 | Phase 5 | Search, filters, saved jobs, seeker dashboard done |
| 6 | Phase 6 | Applications end-to-end + recruiter dashboard done |
| 7 | Phase 7 + early Phase 8 | Admin complete; audits/tests underway |
| 8 | Phase 8 | Release gate, deployment, demo, handover |

If the internship window is shorter, cut S3/S4 polish and optional E2E first (with a recorded manual pass); do not cut security, authorization, application workflow tests, or deployment smoke checks. If more time is available, add accessibility depth, more E2E coverage, or a second demo dataset — not new Must features.

## 6. Phase exit gate checklist (used at every check-in)

- [ ] All scope items for the phase are implemented and match requirements.
- [ ] New/changed rules have automated tests; whole suite passes; lint and production build succeed.
- [ ] Loading, empty, error, pending, success, and permission states for touched screens are done.
- [ ] Responsive (360/768/1024/1440) and keyboard/axe checks are done for touched screens.
- [ ] Security checklist items relevant to the phase are verified (role/ownership, validation, upload, secrets).
- [ ] Docs/ADR/API/data/UI notes are updated for any contract or behavior change.
- [ ] A short demo can be run from the documented commands; known issues are listed.
- [ ] Project owner accepts the phase exit gate.

## 7. Change requests and parking lot

- New feature ideas during a phase are written under **Parking lot** below and are not implemented unless they replace agreed scope or start a new phase.
- A scope change updates [Requirements](02-requirements.md) (and API/data/UI/testing docs) before implementation; architectural changes add or replace an ADR.
- **Parking lot (not approved, not scheduled):** job alerts, email notifications, AI matching, recruiter–Job Seeker chat, multiple resumes, company logos/photo uploads, multi-recruiter companies, interview scheduling, saved-search alerts, exportable admin reports, dark-mode theme, OAuth login, password reset.

## 8. What happens next

1. Owner reviews the Phase 1 delivery report and the proposed visual direction.
2. Owner approves — or requests changes to — the visual direction (concept, palette, typography, layout, component treatments, motion, accessibility). `DESIGN.md` is created only after that approval, and the final tokens/primitives replace the provisional neutral scaffold.
3. Owner confirms or corrects assumptions **A1–A12** and the JavaScript ESM choice carried forward from Phase 0.
4. The live MongoDB-backed health check is confirmed on a machine with MongoDB/Atlas, and the Phase 1 exit gate is accepted.
5. Phase 2 (Authentication & access control) begins only on the owner's explicit go-ahead.

