# 08 · Testing Strategy

| Field | Value |
| --- | --- |
| Status | Phase 0 baseline; Phase 1 verification recorded (in review) |
| Version | 0.1.1 |
| Last updated | 2026-12-24 |
| Related | [Requirements](02-requirements.md), [Architecture](03-architecture.md), [API Specification](05-api-specification.md), [Roadmap](09-roadmap-and-phases.md) |

## 1. Goals and principles

- **Test behavior at the interface.** Unit tests target module rules and pure helpers; integration tests call the REST API the same way the client does; component tests interact with rendered UI as a user would. Tests should survive internal refactoring.
- **Test in the phase that builds the feature.** Every phase ends with its own tests passing; Phase 8 is for closing gaps, end-to-end coverage, audits, and release checks — not for writing all tests at the end.
- **Risk first.** Authentication, authorization/ownership, Application and Job lifecycle transitions, resume privacy, and deletion rules receive exhaustive coverage. Pixel-perfect styling and third-party internals do not.
- **Real database for API tests.** Integration tests run against a dedicated MongoDB test database and a temporary upload directory. No mocks of Mongoose or the database for core flows.
- **Deterministic and fast.** No arbitrary sleeps, no dependence on test order, no calls to external networks. Unique fixtures and explicit cleanup keep suites repeatable.
- **Failures are actionable.** Each test name describes the rule and expected outcome; assertion messages name the relevant error code or DTO field.

## 2. Test levels

| Level | Tooling (planned) | Scope | Typical speed |
| --- | --- | --- | --- |
| **Backend unit** | Vitest | Pure helpers and rule functions: job transition table, application transition table, status-history append rules, validation schemas, `escapeRegex`, pagination parsing, salary/date validators, DTO mappers | Milliseconds |
| **Backend integration / API** | Vitest + Supertest + real MongoDB test DB | Every endpoint group through the Express app: status codes, envelopes, cookies, validation, role/ownership, state changes, uploads (valid/invalid), search/filter/sort/pagination, cascade effects, rate-limit behavior | Fast (hundreds of ms per test) |
| **Frontend component** | Vitest + React Testing Library + jsdom | Route guards, forms and error mapping, `JobCard`, status badges, filters + URL sync, pagination, `ApplyDialog`, `ConfirmDialog`, `FileUpload`, timeline, empty/error/loading states | Fast |
| **End-to-end** | Playwright (adopted in Phase 8) | Three critical journeys against the running SPA + API + test DB: Job Seeker apply/track/withdraw; Recruiter company → job → publish → shortlist/hire; Administrator suspend/remove/restore + read-only application check. Required for the release gate unless the owner explicitly waives it and the manual script is executed and recorded. | Minutes |
| **Manual QA, accessibility, security** | Checklists + axe/Lighthouse + browser tools | Keyboard and screen-reader smoke tests, responsive checks, visual sanity, authorization probing, header inspection, cross-browser pass | Per phase / Phase 8 |

## 3. Test environment and data

- **Server test env (`NODE_ENV=test`):** `MONGODB_URI` must point to a database whose name ends in `_test` (for example `mongodb://127.0.0.1:27017/jobconnect_test`); the config layer refuses to start tests otherwise. Dev, demo, and production databases are never used.
- **Cleanup:** each integration suite clears collections it uses (or drops the test database before/after the run). Tests sharing state within a suite run sequentially (`fileParallelism` tuned accordingly); independent suites may run in parallel only when they use distinct collections or worker-scoped databases.
- **Uploads:** `UPLOAD_DIR` points to a temporary test directory (e.g., `server/tests/.tmp/uploads`) created and removed by the test setup. Fixture PDFs are tiny generated buffers with a valid `%PDF-` header; invalid uploads use text files, wrong MIME, wrong extension, oversized buffers, and empty files.
- **Auth fixtures:** a helper registers/logs in through Supertest's agent so cookies are handled exactly like a browser. Tokens are never bypassed with test-only middleware. bcrypt cost is lowered to 4 in `NODE_ENV=test` only. `JWT_SECRET` is a test-only value.
- **Rate limits:** disabled or raised very high by default in tests so unrelated cases are not throttled; dedicated tests set low thresholds and assert `429` plus `Retry-After`, and reset state afterward.
- **Builders/factories:** `makeUser`, `makeCompany`, `makeJob`, `makeApplication` helpers accept overrides and create valid documents quickly. Tests create only the data they need and never rely on the demo seed script.
- **Clock:** assertions on timestamps use ranges or compare ordering, not exact wall-clock equality. Tests needing relative dates construct them from `Date.now()`.

## 4. Coverage and quality targets

- **Transition matrices:** every legal and illegal source → target pair for Job Posting status and Application Status is covered by unit tests, with representative API tests for ownership/role checks.
- **Authorization:** every sensitive endpoint has at least one test for wrong role, wrong owner (horizontal access), unauthenticated access, and suspended-user access where relevant.
- **Backend coverage:** target at least **70% line coverage** overall, with module rule files (auth, jobs, applications, admin) closer to 80–90%. Coverage is a prompt for missing tests, not a number to game; unreachable defensive branches are documented.
- **Frontend coverage:** critical shared components and form/guard logic tested behaviorally; no blanket percentage target for presentational markup.
- **No known failing tests at a phase gate.** Any skipped or quarantined test is listed with an owner and reason in the phase summary.

## 5. Per-phase test focus

| Phase | Tests added before the exit gate |
| --- | --- |
| 1 | Config validation fails fast on missing/invalid env; `/api/v1/health` responds; client renders shell and route smoke test; lint + production build succeed |
| 2 | Register/login/logout/me; admin-role rejection; duplicate email; generic credential error; suspended login and existing-cookie rejection; admin seed idempotency; rate-limit test; guard/redirect component tests |
| 3 | Profile update validation and normalization; resume upload valid/fake/oversized; replace retains referenced old file and removes unreferenced file; download ownership; company create/update, one-per-recruiter, case-insensitive name uniqueness; company-required rule |
| 4 | Job validation; create draft/published; publish/close/reopen; delete rules; owner isolation; public list/detail excludes non-published; service error mapping; job form + status action component tests |
| 5 | Search keyword/company, filter combinations, sort, pagination meta; regex escaping; public visibility; Saved Job idempotency, closed/removed handling, cascade cleanup; URL filter sync and mobile filter sheet component tests |
| 6 | Apply gates (published job, active resume, duplicate, withdrawn reapply); snapshot immutability; status transition matrix; withdraw rules; concurrent transition guard; cross-Recruiter/cross-Applicant access; resume downloads; applicant/application component tests; start of E2E specs |
| 7 | Stats counts accurate with fixtures; user search/filter/pagination; suspend/reactivate seeker and recruiter side effects (`jobsClosed`), admin cannot be suspended; remove/restore job visibility and edit rules; admin application list/detail read-only + resume download; admin page smoke tests |
| 8 | Full unit/integration/component rerun; three Playwright journeys; security checklist cases; accessibility/keyboard passes; Lighthouse targets; manual cross-browser pass; seed and deployment smoke checks |

### 5.1 Phase 1 verification results (24 Dec 2026)

Environment: Windows 11 ARM64 (Snapdragon X), Node v26.15.0, npm 12.2.3, Git 2.56.1. Commands run from the repository root unless noted.

| Check | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | Pass — ESLint clean for `server/` and `client/` |
| Formatting | `npm run format:check` | Pass — Prettier reports all matched files formatted |
| Server tests | `npm test --prefix server` | Pass — **6 files, 46 tests** |
| Client tests | `npm test --prefix client` | Pass — **3 files, 18 tests** |
| Production build | `npm run build` | Pass — Vite build to `client/dist` (`index.html` 0.73 kB; CSS 30.14 kB / 6.45 kB gzip; JS 444.92 kB / 144.37 kB gzip) |
| Root aggregate | `npm run verify` | Pass — lint → format:check → test → build |

**Server tests (46):** environment schema (defaults, required values, secret/DB-name guards, `_test` suffix rule, no secret echo in messages), database status helper, error-envelope mapping (`AppError`, Zod `422`, hidden internals/stack handling, headers-already-sent delegation), JSON content-type enforcement (`415`), integration behaviour (unknown API/`/api`/non-API 404s, `400 MALFORMED_JSON`, `413 PAYLOAD_TOO_LARGE` over 100 KB, trust-proxy handling), `/api/v1/health` (`200` connected envelope with baseline security headers, `503 SERVICE_UNAVAILABLE` without leaking internals, exempt from rate limiting), and production static serving (SPA fallback with `no-cache`, immutable hashed assets, missing assets and API routes stay JSON 404, HSTS/upgrade-insecure-requests only in production). No test requires a live MongoDB server.

**Client tests (18):** Home scaffold rendering (landmarks, branding, honest disabled search preview), Forbidden and Not Found routing including unknown routes, Not Found → Home navigation, skip-link focus, hash navigation, `Button` variants/pending state, `Input` label/hint/error wiring, `EmptyState`, accessible toast announce/dismiss, Axios same-origin base URL + credentials, documented error-envelope normalization, fallbacks for non-envelope errors, network/timeout/cancel normalization, interceptor adapter failures, and `fetchHealth` envelope unwrapping.

**Browser checks (headless Edge, 24 Dec 2026):** run against the Vite dev server (`/api` proxy) and against a production build served by Express, with **database status stubbed** (see caveat below).

- **Viewports 360, 390, 768, 1024, 1440 px:** `scrollWidth === innerWidth` (no horizontal overflow); one `h1`, one `main`, one `header`, one `footer`; preview search inputs and button remain disabled; keyboard order starts at "Skip to main content" and moves focus to `<main id="main-content">`; next Tab reaches the hero link.
- **axe-core** (WCAG 2.0/2.1/2.2 A/AA + best-practice tags): **0 violations** on Home at 360/768/1440 and on Forbidden and Not Found at 360.
- **Console diagnostics:** **0 console errors, 0 page errors, 0 failed requests** across all browser runs.
- **Server/API smoke (via stub):** `/api/v1/health` → `200 {"data":{"status":"ok","database":"connected"}}`; security headers present (CSP, `X-Frame-Options: DENY`, `nosniff`, referrer policy, permissions policy, no `X-Powered-By`); unknown API route and `/api` → JSON `404 NOT_FOUND`; 110 KB JSON body → `413 PAYLOAD_TOO_LARGE`; Vite proxy to `/api/v1/health` → `200`; production SPA fallback → `200 text/html`, `Cache-Control: no-cache`, HSTS present; hashed asset → `200` with `public, max-age=31536000, immutable`; missing asset → JSON `404` with `no-store`; unknown route under production renders Not Found; `prefers-reduced-motion: reduce` yields `scroll-behavior: auto`.

**Caveats (carry into review):**

- **Live MongoDB was not verified.** No MongoDB service existed on the build machine and a downloaded `mongod.exe` could not start on the ARM64 host (missing x64 VC++ runtime); WSL/Python were not used. Browser, proxy, static-serving, and health-smoke checks therefore used a temporary stub for the database status only; the real Express app, middleware, routes, and built SPA were exercised. The real `200` connected response against MongoDB/Atlas remains to be confirmed during review. Startup failure with an unreachable MongoDB (`ECONNREFUSED`, exit code 1 after ~5.6 s) and env-validation failure (clear messages, exit code 1) were verified.
- **Dependency audit:** server `npm audit --omit=dev` → 0 vulnerabilities; client `npm audit` → 0 vulnerabilities; full server audit (development deps) → 2 moderate advisories via the `nodemon` → `minimatch` chain (no production dependency affected; tracked for resolution or documented acceptance).
- **Visual direction is not approved yet;** the UI exercised above is the provisional neutral scaffold, and no `DESIGN.md` exists.

## 6. Critical scenario matrix

Each row is a required test case (or small set of cases) by Phase 8; phases add them as soon as the feature exists.

| ID | Area | Scenario | Expected |
| --- | --- | --- | --- |
| T-AUTH-01 | Registration | Register valid Job Seeker and Recruiter; register with `role: "admin"` | 201 + cookie for valid roles; 422 for admin; password hash absent from responses |
| T-AUTH-02 | Registration | Duplicate email (case/whitespace variant) | 409 `EMAIL_IN_USE` |
| T-AUTH-03 | Login | Wrong email vs wrong password | Same 401 `INVALID_CREDENTIALS` shape; no account enumeration |
| T-AUTH-04 | Suspension | Suspended user signs in; suspended user reuses a previously valid cookie | 403 `ACCOUNT_SUSPENDED` for both; no protected data returned |
| T-AUTH-05 | Session | Tampered, expired, and missing cookie on `/auth/me` and a protected endpoint | 401 `UNAUTHENTICATED`; cookie clearing on logout |
| T-AUTH-06 | Rate limit | Exceed auth limit from one IP | 429 `RATE_LIMITED` with `Retry-After` |
| T-AUTHZ-01 | Roles | Job Seeker calls recruiter/admin endpoints; Recruiter calls seeker/admin endpoints; Admin calls seeker/recruiter-only mutations | 403 `FORBIDDEN` |
| T-AUTHZ-02 | Ownership | Recruiter B edits/closes/deletes/lists applicants of Recruiter A's job; Recruiter B opens Recruiter A's application or resume | 403 `FORBIDDEN`; no data leakage |
| T-AUTHZ-03 | Ownership | Job Seeker B opens/withdraws/downloads Job Seeker A's application | 403 `FORBIDDEN` for existing resource; 404 for missing |
| T-AUTHZ-04 | Mass assignment | Send `role`, `status`, `postedBy`, `company`, `applicationCount`, `viewer`, `recruiter`, `statusHistory` in bodies | Fields ignored/rejected; stored values unchanged |
| T-PROF-01 | Profile | Update each section with valid/invalid values (URLs, year ranges, array limits, current experience) | 200 and normalized data, or 422 with field details |
| T-PROF-02 | Resume upload | Valid PDF; fake `.pdf` (wrong bytes); wrong MIME; empty; >5 MB; missing file | 200 for valid; 422/413 with documented codes otherwise; file never written for invalid cases |
| T-PROF-03 | Resume replacement | User has old resume referenced by an Application and one unreferenced replacement | Referenced old file kept and downloadable through old Application; unreferenced old file removed |
| T-PROF-04 | Resume privacy | Recruiter tries downloading an Applicant's active profile resume or a non-applicant's resume | Not reachable; only Submitted Resume endpoints authorize |
| T-COMP-01 | Company | Second company for same Recruiter; same name differing by case/whitespace; job create/publish without company | 409 `COMPANY_ALREADY_EXISTS`; 409 `COMPANY_NAME_TAKEN`; 409 `COMPANY_REQUIRED` |
| T-JOB-01 | Job lifecycle | Draft not public; publish appears publicly; close removes from public and blocks apply/save; reopen restores; republish updates `publishedAt` | All match state machine and error codes |
| T-JOB-02 | Deletion | Delete draft; delete closed with 0 apps; delete closed with apps; delete published | 204; 204 with saved-job cleanup; 409 `JOB_HAS_APPLICATIONS`; 409 `INVALID_JOB_TRANSITION` |
| T-JOB-03 | Moderation | Admin removes published/closed job, recruiter edits/publishes/deletes, admin restores | Hidden from public and saved list; recruiter gets 409 `JOB_REMOVED`; restore sets Closed |
| T-JOB-04 | Validation | Missing requirements/skills; salary `max < min`; bad enums; overlong arrays | 422 `VALIDATION_ERROR` with field details |
| T-SEARCH-01 | Search | Keyword matches title, description, skill, company name; filters combine with AND; newest/oldest sort; pagination meta | Only matching Published jobs; correct ordering and meta |
| T-SEARCH-02 | Safety | Query with `.*`, `(a+)+$`, `[`, very long input | Treated literally or rejected by max length; no crash, no matches from raw regex behavior |
| T-SAVE-01 | Saved Jobs | PUT twice; DELETE twice; save non-published; closed after save; admin removes after save; job deleted | Idempotent 204s; 404 on non-published save; closed remains listed; removed hidden; cascade cleanup |
| T-APP-01 | Apply gates | Apply without resume; apply to draft/closed/removed job; apply twice; apply again after withdrawal | 409 `RESUME_REQUIRED`; 404 `JOB_NOT_FOUND`; 409 `ALREADY_APPLIED` (both times) |
| T-APP-02 | Snapshot | Apply, replace active resume and edit profile/cover note | Application keeps Submitted Resume, Cover Note, and initial history unchanged; new Applications use new resume |
| T-APP-03 | Transitions | Exhaustive transition matrix as owning Recruiter; wrong Recruiter; Applicant tries to change status | 200 for allowed; 409 `INVALID_STATUS_TRANSITION`; 403 for non-owner; history grows only on success |
| T-APP-04 | Withdraw | Withdraw from submitted, under_review, shortlisted; attempt from hired, rejected, withdrawn | 200 + `withdrawn` + history; 409 for terminal states |
| T-APP-05 | Concurrency | Two simultaneous transitions from the same current status | Exactly one succeeds; the other receives 409/current-state error; history has one appended entry |
| T-APP-06 | Resume access | Applicant, Job's Recruiter, and Admin download Submitted Resume; unrelated Recruiter/Job Seeker cannot | 200 PDF for authorized; 403/404 for others |
| T-ADMIN-01 | Stats | Compute stats from known fixture counts | All numbers match, including last-7-days counts |
| T-ADMIN-02 | User management | Search/filter/paginate users; suspend/reactivate Job Seeker; suspend Recruiter with published jobs; attempt to suspend Admin | Counts and `jobsClosed` correct; restricted access; 409 `CANNOT_SUSPEND_ADMIN`; reactivate does not republish |
| T-ADMIN-03 | Read-only applications | Admin lists/filters/details/resumes; attempts to change status | Reads succeed; no status-change endpoint (404/405); admin UI shows no status action controls |

## 7. Manual QA, accessibility, and performance checks

**Every UI phase**

- Render new/changed screens at 360, 390, 768, 1024, and 1440 px; verify no horizontal page scroll, no clipped controls, and usable mobile navigation/filters.
- Complete the primary flow using only the keyboard; confirm visible focus, logical order, Escape/cancel behavior, and focus return for every overlay.
- Run axe DevTools (or `@axe-core/playwright` in Phase 8) on each new screen; fix serious/critical issues.
- Run Lighthouse on Home, Jobs, Job detail, and one dashboard screen; record scores in the phase summary. Phase 8 targets: Accessibility ≥ 95, Performance ≥ 85 mobile / ≥ 90 desktop on core public pages, Best Practices ≥ 90.
- Test long content: 100-character job title, long company name, 30 skills, 20 requirements, long applicant names, and empty/zero states. Text wraps; excerpts are the only truncation.
- Check browser console and network panel: no unhandled errors, no failed requests caused by the app, no sensitive data in URLs, and correct status codes.
- Simulate slow network (Fast 3G / throttled) for list and detail loading: skeletons, disabled pending buttons, preserved form input on error.

**Phase 8 cross-browser pass:** latest Chrome and Edge on Windows; Firefox on Windows; Safari on macOS/iOS if a device or service is available (otherwise record it as not executed). Verify login cookie behavior, file upload/download, dialogs, and one full apply flow.

## 8. Definition of Done and bug handling

**A feature is Done when:**

1. Its acceptance criteria and FR IDs in [Requirements](02-requirements.md) are met, including error and edge cases.
2. Server-side validation, authorization, and ownership are implemented and tested; no rule relies only on hidden UI.
3. Loading, empty, error, pending, and success states are designed and implemented.
4. Responsive behavior and keyboard/accessibility checks for the touched screens pass.
5. Unit/integration/component tests for the behavior pass; existing tests still pass.
6. `lint` and production build succeed; no new console errors.
7. Relevant docs (requirements/API/data/UI/ADR) are updated when behavior or contract changed.
8. A demo path can be shown in under two minutes and the phase checklist is updated.

**Bug severity**

| Severity | Definition | Examples | Gate rule |
| --- | --- | --- | --- |
| **S1 — Blocker** | Security/privacy breach, data loss/corruption, or core flow impossible | Role escalation, resume exposed, application status corrupted, app cannot start | Zero open at any phase gate |
| **S2 — Major** | Important function broken with no reasonable workaround, or a documented requirement unmet | Apply fails, wrong status shown, admin cannot suspend, upload of valid PDF fails | Zero open at phase exit |
| **S3 — Minor** | Function works with an awkward workaround or limited edge case | Wrong sort after unusual filter sequence, confusing validation wording | Tracked; fix before release if feasible |
| **S4 — Polish** | Cosmetic or copy nit without functional impact | Spacing inconsistency, awkward label | Backlog; not a gate blocker |

Bugs found during a phase are fixed in that phase when S1/S2; S3/S4 are recorded and prioritized before Phase 8.

## 9. Test commands

These scripts were created in Phase 1 and may be refined later, but the intent is fixed (results in §5.1):

| Location | Command | Purpose |
| --- | --- | --- |
| `server/` | `npm test` | All backend unit + integration tests (no live DB required in Phase 1) |
| `server/` | `npm run test:watch` / `npm run test:coverage` | Focused watch mode / coverage run |
| `client/` | `npm test` | Component tests (Vitest + RTL) |
| `client/` | `npm run test:watch` / `npm run test:coverage` | Local watch mode / coverage run |
| `client/` | `npm run lint`, `npm run build` | Static checks + production build |
| `e2e/` or root | `npm run test:e2e` | Playwright journeys (Phase 8) |
| root | `npm run verify` | Runs lint, format check, both test suites, and the client production build in sequence |

Test environment values live in `server/.env.test` (gitignored) with a committed `.env.test.example` showing names only. The test setup clears the test database and temp upload directory; it refuses to run if `MONGODB_URI` does not end with `_test`.

## 10. Phase 8 release gate

- [ ] Backend unit + integration and frontend component suites pass from a clean install.
- [ ] Playwright journeys pass (or owner-approved waiver + recorded manual run).
- [ ] Every row in §6 has a passing automated test, except rows explicitly marked manual (cross-browser, screen reader).
- [ ] Security acceptance checklist in [Security §13](07-security-and-privacy.md#13-security-acceptance-checklist-phase-8-gate) is complete.
- [ ] Accessibility: axe clean on core screens; keyboard and screen-reader smoke checks complete; Lighthouse targets met or deviations documented.
- [ ] Performance: read endpoints meet the p95 target on the demo dataset; Lighthouse targets met or deviations documented.
- [ ] Demo seed creates realistic data without errors and is documented as fictitious sample data.
- [ ] Production build starts, serves SPA fallback and API from one origin, health check passes, secure cookie works over HTTPS.
- [ ] README/docs updated with final run instructions, demo script, known limitations, and test results.

