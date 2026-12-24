# 03 · Architecture

| Field | Value |
| --- | --- |
| Status | Phase 0 baseline; Phase 1 foundation implemented (in review) |
| Version | 0.1.1 |
| Last updated | 2026-12-24 |
| Related | [Requirements](02-requirements.md), [Data Model](04-data-model.md), [API Specification](05-api-specification.md), [ADR-0001](adr/0001-separate-spa-and-rest-api.md) |

## 1. Architectural overview

JobConnect is a **modular monolith** with two source projects in one repository:

- `client/` — a React single-page application built with Vite.
- `server/` — an Express REST API that owns all business rules, persistence, and file access.

In production, **one Node.js process** serves both the built SPA and `/api/v1` from the same origin. In development, Vite serves the SPA on port 5173 and proxies `/api` to Express on port 5000, so the browser still sees one origin. This keeps cookies first-party and deployment simple (see [ADR-0001](adr/0001-separate-spa-and-rest-api.md), [ADR-0002](adr/0002-http-only-cookie-jwt-sessions.md)).

```mermaid
flowchart LR
    B[Browser<br/>React SPA] -->|same-origin HTTPS| W[Express app<br/>server/]
    W -->|serves static build| SPA[client/dist]
    W -->|/api/v1/*| API[Feature modules<br/>auth · profiles · companies · jobs<br/>saved-jobs · applications · admin]
    API --> DB[(MongoDB<br/>Mongoose)]
    API --> FS[(Private uploads directory<br/>Resume PDFs)]
```

| Environment | SPA served by | API requests | Cookies |
| --- | --- | --- | --- |
| Development | Vite dev server `:5173` | Vite proxy `/api` → Express `:5000` | First-party on `localhost:5173` |
| Test | Supertest against Express app | Direct to Express app | Simulated by test agent |
| Production | Express static middleware | Same Express process | First-party, `Secure` |

**Language and runtime convention:** JavaScript (ES modules) on both client and server, with Node.js LTS. TypeScript is not part of the MVP unless requested before Phase 1. Exact dependency versions are locked when the projects are scaffolded in Phase 1.

## 2. Guiding principles

1. **The server is the authority.** UI guards improve experience, but roles, ownership, transitions, and validation are enforced in backend modules and unique indexes.
2. **Deep feature modules, thin HTTP adapters.** Each backend feature hides its rules and persistence behind a small exported interface. Controllers validate/translate HTTP and call the module; they do not contain business rules. Other modules never import a module's Mongoose models directly.
3. **One obvious seam per external dependency.** Resume file storage and the database are reached through narrow adapters so they can be replaced or tested without rewriting rules.
4. **Same origin by default.** Avoid cross-origin cookie complexity and CORS configuration drift; revisit only with a new ADR.
5. **Single deployable, clear boundaries.** No microservices, message queues, or separate search servers for the MVP. Modularity lives inside the backend, not in network hops.
6. **Invariants are enforced twice.** Validate at the edge for good messages, re-check in modules for correctness, and back critical uniqueness rules with MongoDB indexes.
7. **Boring, understandable tooling.** React Context + feature hooks, Axios, Mongoose, Zod, and Tailwind are enough for this scope. No Redux, GraphQL, or generic repository layer.

## 3. Backend architecture

```text
HTTP request
  → route adapter (auth middleware → role guard → Zod validation)
  → module interface (exported function)
  → module implementation (rules, ownership, state transitions)
  → Mongoose model / storage adapter
  → response DTO (whitelisted fields only)
```

- **Route adapter / controller:** parses params/query/body, calls one module operation, shapes the response envelope. No business branching beyond HTTP mapping.
- **Middleware:** `requireAuth` verifies the JWT cookie, loads the User fresh from MongoDB, rejects missing/suspended accounts, and attaches `req.user`. `requireRole(...roles)` checks the current database role. Ownership is checked inside the module operation.
- **Module interface:** a small set of exported async functions, each taking plain arguments (`actorId`, `input`) and returning DTO-ready data or throwing `AppError`.
- **Module implementation:** private helpers, Mongoose models, validation rules, and cross-module calls through other modules' interfaces.
- **Adapters:** Mongoose models and `ResumeStorage` live behind module functions.

### 3.1 Modules and responsibilities

| Module | Owns | Key operations (internal interface) | Depends on |
| --- | --- | --- | --- |
| **auth** | User credentials, JWT signing/verification, cookie options, session view | `register`, `login`, `logout`, `getSession` | — (the `/auth/me` route adapter composes `hasResume` from profiles and `hasCompany` from companies) |
| **profiles** | SeekerProfile, active Resume metadata, resume file lifecycle | `getProfile`, `updateProfile`, `replaceResume`, `openActiveResume`, `getActiveResumeForApplication`, `getProfileForAdmin` | ResumeStorage |
| **companies** | CompanyProfile | `getMine`, `create`, `update`, `requireForRecruiter`, `getSummary`, `getForAdmin` | — |
| **jobs** | JobPosting lifecycle, public search, admin moderation of postings | `searchPublished`, `getPublished`, `create`, `listOwned`, `getOwned`, `updateOwned`, `publishOwned`, `closeOwned`, `deleteOwned`, `listForAdmin`, `getForAdmin`, `removeByAdmin`, `restoreByAdmin`, `closeAllPublishedByRecruiter` | companies |
| **saved-jobs** | SavedJob | `listMine`, `save`, `remove` | jobs |
| **applications** | Application, Application History, Submitted Resume access, status state machine | `apply`, `listMine`, `getMine`, `withdrawMine`, `listForJob`, `getForRecruiter`, `transitionForRecruiter`, `openResumeForRecruiter`, `listForAdmin`, `getForAdmin`, `openResumeForAdmin` | jobs, profiles |
| **admin** | Platform statistics and account status orchestration; no separate collection | `getStats`, `listUsers`, `getUser`, `setUserStatus` | profiles, companies, jobs, applications |

**Dependency direction:** `admin` may call all modules; `applications` calls `jobs` and `profiles`; `saved-jobs` calls `jobs`; `jobs` calls `companies`. None of these call `admin`. `auth` calls no domain module. No circular module dependencies are allowed.

### 3.2 Auth and session flow

1. `POST /auth/login` validates the body, loads the User with `passwordHash`, compares with bcrypt, and rejects suspended accounts.
2. `auth` signs a JWT containing a minimal subject (`sub = userId`) and sets it as `jobconnect_token` in an HTTP-only, `SameSite=Lax`, `Secure` (production) cookie valid for the configured lifetime (default 1 day).
3. Every protected request passes through `requireAuth`: verify signature and expiry, load the User fresh from MongoDB, reject if missing or `suspended`, attach `{ id, role, name, email }` to the request.
4. `requireRole` runs before the route adapter. Modules then verify ownership using the actor ID from the session, never from the request body.
5. `POST /auth/logout` clears the cookie. Because no server-side session store or token blocklist exists in the MVP, logout is client-side/cookie removal; a copied token stays valid until expiry. Suspension still takes effect immediately because the User is loaded on every request.

### 3.3 Resume upload and replacement flow

1. `POST /profile/resume` accepts one multipart field named `resume`; Multer uses **memory storage** with a 5 MB limit.
2. The profiles module checks the MIME type (`application/pdf`), file extension, and the `%PDF-` magic bytes; rejects empty or oversized files.
3. The `ResumeStorage` adapter writes the bytes under a random UUID filename (no user-controlled path) inside the private upload directory and returns storage metadata.
4. The module updates `SeekerProfile.resume` with `{ storedName, originalName, mimeType, size, uploadedAt }`.
5. If a previous Resume existed, the module counts Applications whose `resume.storedName` equals the old stored name. The old file is deleted only when that count is zero; otherwise it remains as a **Submitted Resume** for existing Applications.
6. If the profile update fails after writing the new file, the new file is removed on a best-effort basis.

Files are never served by Express static middleware or exposed by URL filename. Authorized downloads stream the file with `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="…"`, and `X-Content-Type-Options: nosniff`.

### 3.4 Apply-to-job flow

1. Route: `POST /api/v1/jobs/:jobId/applications`, role **Job Seeker**, validated `coverNote` (optional, max 1,500 characters).
2. `jobs.getPublishedForApplication(jobId)` returns the Published Job Posting or throws `JOB_NOT_FOUND` (non-published postings are indistinguishable from missing ones).
3. `profiles.getActiveResumeForApplication(actorId)` returns the active Resume metadata or throws `RESUME_REQUIRED`.
4. The applications module builds the Application with `job`, `applicant`, `recruiter = job.postedBy`, a deep copy of the resume metadata as `resume`, the Cover Note, status `submitted`, and the initial Application History entry.
5. MongoDB's unique index on `(job, applicant)` resolves concurrent duplicate attempts; error `11000` maps to `ALREADY_APPLIED`.
6. The module returns the created Application DTO. It does not require a multi-document transaction: the critical uniqueness rule is a single-document/index invariant, and no other document is mutated.

### 3.5 Status transition flow

`PATCH /recruiter/applications/:id/status` → applications module loads the Application → verifies `application.recruiter` equals the actor → checks the transition table for the target status → updates `status` and appends `{ status, changedBy, changedAt }` to `statusHistory` in one atomic `findOneAndUpdate` with the current status as a condition. If the conditional update matches nothing, the module re-reads to distinguish "not found/forbidden" from `INVALID_STATUS_TRANSITION`. This prevents two concurrent status changes from silently overwriting each other.

### 3.6 Job lifecycle and deletion flow

- Publishing, closing, removing, and restoring update only the Job Posting document plus derived timestamp fields (`publishedAt`, `closedAt`, `removedAt`) using status preconditions.
- Deleting a Job Posting: load and verify ownership → require status `draft`, or `closed` with `applications.countForJob(jobId) === 0` (otherwise `JOB_HAS_APPLICATIONS`) → delete related Saved Jobs → delete the Job Posting → return `204`.
- Suspending a Recruiter: admin module calls `jobs.closeAllPublishedByRecruiter(userId)` (bulk update with `closedAt`) before/with setting `status = suspended`; the endpoint reports how many postings were closed. Reactivation only sets `active`.

### 3.7 Search implementation

- `q` is trimmed, limited to 100 characters, and regex-escaped. It matches case-insensitively against Job Posting `title`, `description`, `skills`, and the name of matching Company Profiles. Empty `q` matches all Published postings.
- Filters use exact enum matches plus escaped, case-insensitive partial `location`; all active filters combine with `AND`.
- Sort by `publishedAt` descending (default) or ascending. Pagination uses `page`/`limit` with `limit ≤ 50`, `skip = (page - 1) * limit`, and runs list and total-count queries in parallel.
- This is intentionally simple for up to ~10,000 postings. Atlas Search or a text index with relevance ranking is future work, not MVP.

### 3.8 Error handling

- Modules throw `AppError(status, code, message, details?)`; the central error middleware maps known errors to the standard envelope.
- Zod validation errors → `422 VALIDATION_ERROR` with field details. Mongoose `CastError` on an `id` → `404`/`422` as appropriate; Mongoose validation errors are a safety net → `422`; duplicate key `11000` → operation-specific `409` codes.
- Unknown errors are logged server-side and returned as `500 INTERNAL_ERROR` without stack traces in production. Unknown `/api` routes return a JSON `404`; SPA routes fall back to `index.html`.

## 4. Frontend architecture

### 4.1 Layers

- **App shell:** router, providers, public layout, authenticated `AppShell` with role-aware navigation, error boundary, and global toast region.
- **Auth context:** bootstraps `/auth/me`, exposes `user`, `hasResume`, `hasCompany`, `login`, `register`, `logout`, `refreshSession`, and loading state. It is the only global domain state.
- **Feature modules:** `auth`, `jobs`, `saved-jobs`, `applications`, `profile`, `company`, `dashboard`, `admin`. Each owns its pages, feature components, API calls, and hooks; cross-feature reuse goes through shared `components/ui`, `lib`, and `api`.
- **API adapter:** one Axios instance with base URL `/api/v1` and `withCredentials: true`; an interceptor normalizes errors into `{ status, code, message, details }` and lets features handle `401`/`403` deliberately instead of hiding them.
- **Shared UI primitives:** `Button`, `IconButton`, `Input`, `Textarea`, `Select`, `Checkbox`, `TagInput`, `FileUpload`, `Modal`, `ConfirmDialog`, `Drawer`, `Tabs`, `Badge`, `StatusBadge`, `Pagination`, `EmptyState`, `ErrorState`, `Skeleton`, `Toast`, `DataTable`/responsive list, `Avatar`, `SkipLink`.
- **Styling:** Tailwind with design tokens defined once (colors, type scale, spacing, radii, shadows, focus ring, motion durations). Tokens and visual direction are recorded in `DESIGN.md` before UI screens are built, based on [UI/UX §12](06-ui-ux-specification.md#12-visual-direction--to-be-locked-in-phase-1).

### 4.2 Routing and guards

- `GuestRoute` redirects an authenticated User to their role home (or safe `next`).
- `ProtectedRoute` requires a session and allowed roles; unauthenticated Users go to `/login?next=<path>`, authenticated Users without the role go to `/forbidden`.
- Role landing pages: Job Seeker `/dashboard`, Recruiter `/recruiter`, Administrator `/admin`.
- Route-level code splitting (`React.lazy` + `Suspense`) for role sections; a lightweight route loader while auth bootstraps.
- Complete route map is in [UI/UX §4](06-ui-ux-specification.md#4-routes-and-guards).

### 4.3 Data fetching and state rules

- Server data is fetched in feature hooks with `loading | error | data` states; list screens use `AbortController` to cancel stale requests on filter changes.
- Search/filter state lives in the URL (`useSearchParams`); the API is the source of truth for results.
- No Redux, Zustand, or TanStack Query in the MVP. If a feature's state becomes too complex, it is extracted into a feature hook rather than a global store.
- **Optimistic updates:** allowed only for the Saved Job toggle (revert on error). Application Status changes, job publish/close/delete, and account status changes wait for server confirmation and then update local state.
- Mutations disable their trigger while pending, show inline or toast feedback, and refresh derived counts on success.

### 4.4 Forms and file upload

- Controlled forms with client-side constraint checks (same limits as the API) and field-level errors. Server `details` map to fields when possible; otherwise a form-level alert appears.
- Unsaved-changes guard on profile, company, and job forms when navigating away.
- Resume upload uses a file input constrained to `.pdf`, shows selected file name/size, upload progress/disabled state, and current Resume metadata with Replace/Download actions.
- Repeatable sections (education, experience) use add/remove row controls with stable keys and accessible labels.

### 4.5 Motion

Framer Motion is used for purposeful transitions only: overlay/drawer enter-exit, subtle page/section fades, list item entrance for newly loaded results, and toast presence. Core content is never hidden behind an animation waiting to start; layout does not shift on load; `useReducedMotion` disables transforms and reduced-motion variants are provided for every animated component. Details are in [UI/UX §11](06-ui-ux-specification.md#11-motion).

## 5. Cross-cutting concerns

| Concern | Approach | Reference |
| --- | --- | --- |
| Security | Helmet, strict JSON body limit, rate limits, HTTP-only cookie JWT, fresh DB User lookup per request, role + ownership checks, Zod validation, private uploads, safe error messages | [Security & Privacy](07-security-and-privacy.md) |
| Configuration | `server/src/config/env.js` parses `process.env` with Zod at startup and exits with a clear message if required values are missing or invalid. The client receives no secrets; only `VITE_*` values are exposed. | [Setup §4](10-setup-and-deployment.md#4-environment-variables) |
| Validation | Zod schemas at route adapters validate params, query, and body; modules enforce invariants; Mongoose schemas enforce type/format safety nets; unique indexes enforce identity rules. | [API Specification](05-api-specification.md) |
| Errors and logging | One `AppError` type and one error envelope; request IDs optional; server logs include method, path, status, and error code, never passwords, tokens, cookies, or resume contents; client shows actionable messages. | [Security §9](07-security-and-privacy.md#9-logging-and-error-handling) |
| Accessibility | Semantic landmarks, focus management, labelled controls, status announcements, reduced motion, keyboard-tested dialogs/menus/drawers | [UI/UX §10](06-ui-ux-specification.md#10-accessibility) |
| Performance | Pagination and projection on lists, indexed query shapes, parallel count/list queries, route-level code splitting, memoized filter options, no oversized images | [Requirements §5](02-requirements.md#5-non-functional-requirements) |
| Observability | `/api/v1/health` reports API + database connectivity; startup logs config summary without secrets; phase demos verify key flows manually | [Setup §8](10-setup-and-deployment.md#8-health-checks-and-troubleshooting) |

## 6. Runtime topology and configuration

- **Development:** `npm run dev` in `server/` starts Express with nodemon on `PORT` (default 5000) and connects to `MONGODB_URI`. `npm run dev` in `client/` starts Vite on 5173 with a proxy for `/api` → `http://localhost:5000`. No CORS is needed because the browser calls Vite's origin.
- **Production:** `npm run build` in `client/` emits `client/dist`. Express serves that directory with long-lived caching for hashed assets and `no-cache` for `index.html`; any `GET` that is not `/api/*` and does not look like a file returns `index.html`. `/api/*` unknown routes return the JSON error envelope.
- **Uploads:** the upload directory comes from `UPLOAD_DIR` (default `uploads/resumes` relative to `server/`). It is created at startup if missing, gitignored, never mounted under a public static path, and must be backed by a persistent disk in production.
- **CORS (optional):** disabled by default. If someone deploys the client and API on different origins, they must add an explicit allowlist with credentials and revisit CSRF/cookie settings; this is not the supported MVP topology.
- **Health:** `GET /api/v1/health` returns 200 when the process is up and MongoDB is connected (503 otherwise) and is suitable for the hosting platform's health check.

## 7. Data consistency and transactions

- The MVP must run against a local standalone MongoDB as well as Atlas, so it **does not rely on multi-document transactions**.
- Single-document writes use atomic operators (`$set`, conditional `findOneAndUpdate` with the expected current status) to prevent lost updates during concurrent lifecycle or status transitions.
- Cross-document invariants are protected by unique indexes: email, Company Profile owner/name, Application `(job, applicant)`, Saved Job `(jobSeeker, job)`, and SeekerProfile `user`.
- Multi-collection operations (resume replacement + old file cleanup, Recruiter suspension → close postings, job deletion → remove saved jobs) are ordered so partial failure leaves data safe and retryable:
  - Resume replacement writes and attaches the new file before optionally deleting the old one; failures clean up the newly written file.
  - Suspension sets account status and closes Published postings; if closing fails, the operation fails and is retried rather than reporting success.
  - Job deletion removes Saved Jobs before the Job Posting, after confirming zero Applications.
- A rare race between an in-flight Application and a close-then-delete sequence is accepted for the MVP's single-operator scale; if the project later needs strict serializable guarantees, transactions can be enabled on an Atlas replica set without changing module interfaces.

## 8. Planned repository layout

```text
Job-Portal/
├── README.md
├── PRODUCT.md
├── GLOSSARY.md
├── DESIGN.md                         # created during Phase 1 visual-direction shaping
├── docs/
│   ├── 01-project-proposal.md … 10-setup-and-deployment.md
│   └── adr/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js                # React plugin + /api dev proxy
│   ├── .env.example                   # optional VITE_* values only
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── api/http.js                # Axios instance + error normalization
│   │   ├── app/                       # router, providers, guards, layouts, ErrorBoundary
│   │   ├── components/ui/             # shared primitives (Button, Modal, EmptyState, …)
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── jobs/
│   │   │   ├── saved-jobs/
│   │   │   ├── applications/
│   │   │   ├── profile/
│   │   │   ├── company/
│   │   │   ├── dashboard/
│   │   │   └── admin/
│   │   ├── hooks/
│   │   ├── lib/                       # formatters, constants, class helper
│   │   └── styles/                    # Tailwind entry + tokens
│   └── public/
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── server.js                  # connect DB, start HTTP listener
│   │   ├── app.js                     # Express app, middleware, route mounting, static serving
│   │   ├── config/                    # env.js, db.js
│   │   ├── middleware/                # auth, roles, validate, rateLimit, notFound, error
│   │   ├── lib/                       # AppError, asyncHandler, escapeRegex, pagination, cookies
│   │   ├── modules/
│   │   │   ├── auth/                  # user.model, auth.module, controller, routes, validation
│   │   │   ├── profiles/              # seekerProfile.model, profile + resume logic
│   │   │   ├── companies/             # company.model, rules
│   │   │   ├── jobs/                  # job.model, search + lifecycle
│   │   │   ├── saved-jobs/            # savedJob.model, rules
│   │   │   ├── applications/          # application.model, state machine + snapshots
│   │   │   └── admin/                 # stats, user management orchestration
│   │   ├── storage/                   # resumeStorage interface + local disk adapter
│   │   ├── routes/index.js            # mounts /api/v1
│   │   └── scripts/                   # seedAdmin.js, seedDemo.js
│   ├── tests/                         # unit/, integration/, helpers/
│   └── uploads/resumes/               # runtime only; gitignored
└── e2e/                               # optional Playwright specs (Phase 8)
```

Module files follow a consistent pattern (`*.model.js`, `*.module.js`, `*.controller.js`, `*.routes.js`, `*.validation.js`) so a reader can locate the interface, rules, HTTP mapping, and input schemas quickly. Exact file names may be simplified during Phase 1 as long as the module seam and ownership boundaries remain.

### 8.1 Phase 1 foundation — implemented layout

**Status (Phase 1, in review):** the tree above remains the target architecture. Only foundation files exist so far; `features/`, domain modules, `scripts/`, storage, and `e2e/` are Phase 2+.

```text
Job-Portal/
├── package.json                      # root orchestration scripts only (install:all, dev, dev:server, dev:client, build, test, lint, format:check, verify)
├── scripts/dev.mjs                   # root `npm run dev` launcher: starts API + SPA, preflights deps/env, stops both on exit/Ctrl+C
├── .nvmrc · .editorconfig · .gitattributes · .gitignore · .prettierrc.json · .prettierignore
├── client/
│   ├── index.html · vite.config.js · eslint.config.js · .env.example
│   └── src/
│       ├── main.jsx · App.jsx
│       ├── components/
│       │   ├── ErrorBoundary.jsx
│       │   ├── layout/SiteHeader.jsx · SiteFooter.jsx
│       │   └── ui/Button.jsx · Input.jsx · EmptyState.jsx · Toast.jsx · button-styles.js
│       ├── context/toast-context.js · ToastProvider.jsx
│       ├── hooks/useToast.js · useDocumentTitle.js
│       ├── layouts/PublicLayout.jsx
│       ├── pages/Home.jsx · Forbidden.jsx · NotFound.jsx
│       ├── routes/AppRoutes.jsx
│       ├── services/api.js            # Axios instance + error normalization (+ api.test.js)
│       ├── styles/index.css           # Tailwind v4 entry + provisional neutral scaffold tokens
│       ├── utils/cn.js
│       └── test/setup.js · app.test.jsx · ui.test.jsx
└── server/
    ├── package.json · .env.example · .env.test.example · eslint.config.js · vitest.config.js · prettier config
    ├── src/
    │   ├── server.js                  # env validation, DB connect, listen, graceful shutdown
    │   ├── app.js                     # Helmet/CSP, limits, request logging, routing, static SPA, error handling
    │   ├── config/env.js · database.js
    │   ├── lib/app-error.js
    │   ├── middleware/request-id.js · request-logger.js · require-json.js · rate-limit.js · not-found.js · error-handler.js
    │   └── routes/index.js · health.routes.js
    └── tests/config/{env,database}.test.js · unit/error-handling.test.js · integration/{health,errors,static}.test.js · helpers/env.js
```

**Deviations from the planned tree (names only; seams unchanged):**

- The client API client is `src/services/api.js` (planned as `src/api/http.js`) and owns the Axios instance, credential settings, and error normalization.
- Routing lives in `src/routes/AppRoutes.jsx`; providers/composition in `src/main.jsx` + `src/App.jsx`; the shared layout in `src/layouts/PublicLayout.jsx`; header/footer in `src/components/layout/`; the error boundary in `src/components/ErrorBoundary.jsx` (no separate `src/app/` folder yet).
- Server `config/db.js` is named `src/config/database.js`; middleware is split into small focused files; `lib/app-error.js` holds `AppError`. Phase 2 modules will add `*.model.js` / `*.module.js` / `*.controller.js` / `*.routes.js` / `*.validation.js` under `src/modules/`.
- `DESIGN.md` does not exist yet: it is created only after the owner approves the visual direction (see [UI/UX §12](06-ui-ux-specification.md#12-visual-direction--to-be-locked-in-phase-1)).

## 9. Deliberate exclusions and trade-offs

| Not doing | Why | Revisit when |
| --- | --- | --- |
| Microservices or separate API services | Single team, small domain, simple deployment; module boundaries give most of the separation benefit | Scale or team ownership demands independent deploys |
| Generic repository/DAO layer | Mongoose models already isolate persistence; a pass-through repository would add ceremony without leverage | Swapping databases or needing multiple persistence adapters |
| Redux / React Query | Auth context plus feature hooks cover the state needs and are easier for a BCA project to explain | Caching, offline, or cross-feature server state becomes complex |
| TypeScript | Keeps the proposal's JavaScript stack and setup simpler | Before Phase 1 if the owner prefers typed contracts; migration later is costlier |
| Refresh tokens / token blocklist | Cookie session with 1-day expiry and fresh DB user checks is sufficient for MVP; no email infrastructure | Public production launch with stricter session requirements |
| Multi-document transactions | Local standalone MongoDB compatibility and simpler setup; invariants are designed around single documents and unique indexes | Strict consistency requirements on Atlas replica set |
| Cloud object storage | Avoids external credentials and cost for an internship demo; storage seam keeps it swappable | Deploying to an ephemeral host or handling real user data |
| Soft-deleting Job Postings | Explicit `draft`, `published`, `closed`, and `removed` statuses already model visibility and moderation | Audit/retention requirements appear |

