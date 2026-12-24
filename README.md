# JobConnect — Smart Job Portal System

**BCA internship project · MERN stack · Phase 1: Foundation & visual direction (in review)**

JobConnect is a web-based job portal that connects **Job Seekers** with **Recruiters** through a centralized platform. Job Seekers build a profile, upload a resume, discover jobs, save roles, apply, and track applications. Recruiters create a company profile, publish job postings, and manage applicants. An Administrator oversees accounts, job postings, and platform statistics.

## Current status

- **Phase 0 (Documentation)** baseline is in place: the documentation set and four ADRs live in `docs/`.
- **Phase 1 (Foundation)** is built and **in review**: a runnable Express API and React SPA skeleton, repository tooling, automated tests, base UI primitives, and a provisional neutral homepage scaffold.
- **Visual direction is awaiting explicit owner approval.** `DESIGN.md` and the final palette/typography are not locked yet; the client uses clearly marked provisional neutral scaffold tokens.
- **No Phase 2+ features exist yet** — there is no authentication, User model, domain collection, job data, or upload handling.
- Assumptions **A1–A12** in [Requirements §10](docs/02-requirements.md#10-assumptions-to-confirm) are carried forward as the working Phase 0 baseline (JavaScript ESM on both sides). Flag any that should change during review.

## Quick start

Prerequisites: Node.js 26.x (`.nvmrc` = `26`; npm is bundled), Git, and a MongoDB server (`mongodb://127.0.0.1:27017/jobconnect`) or a MongoDB Atlas cluster. No Python, WSL, Docker, or Redis is required.

```powershell
# 1. Install both apps (root scripts only orchestrate; dependencies stay per app)
npm run install:all

# 2. Create the server env file and replace every placeholder (never commit .env)
Copy-Item server/.env.example server/.env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
#    → paste the output as JWT_SECRET; set MONGODB_URI and ADMIN_* values in server/.env

# 3. Start MongoDB (local service or Atlas), then start API + SPA together
#    API: http://localhost:5000 · SPA: http://localhost:5173 (Vite proxies /api to :5000)
npm run dev
```

`npm run dev` runs the API and the SPA in one terminal and stops both with `Ctrl+C`. Prefer separate terminals? Use `npm run dev:server` and `npm run dev:client` instead. `npm run dev` checks for installed dependencies and `server/.env` before starting and tells you what is missing.

`.env.example` placeholders are intentionally rejected at startup until replaced. The SPA is served at `/`; `/api/v1/health` returns `200 {"data":{"status":"ok","database":"connected"}}` only while MongoDB is connected; otherwise it returns `503 SERVICE_UNAVAILABLE` (Express itself may still be running). Full environment reference, test environment, scripts, and troubleshooting: [docs/10-setup-and-deployment.md](docs/10-setup-and-deployment.md).

## Verification

Run from the repository root:

| Command | What it runs |
| --- | --- |
| `npm run verify` | `lint` → `format:check` → `test` → `build` |
| `npm run lint` | ESLint in `server/` and `client/` |
| `npm run format:check` | Prettier check in `server/` and `client/` |
| `npm test` | Vitest suites in `server/` and `client/` |
| `npm run build` | Production SPA build to `client/dist/` |

**Phase 1 results (24 Dec 2026):** server **6 test files / 46 tests passing**; client **3 test files / 18 tests passing**; lint and Prettier clean; production build succeeds (`client/dist/index.html` + hashed CSS/JS assets). Headless Edge checks at 360, 390, 768, 1024, and 1440 px showed no horizontal overflow, no console or page errors, zero axe-core violations on Home, Forbidden, and Not Found, and a working keyboard skip link.

**Known verification gap:** no MongoDB service was available on the build machine, so a live database connection and a real DB-backed `/api/v1/health` `200` were **not** verified. Env validation, error envelopes, health `200`/`503` behaviour, static serving, and the Vite proxy were verified with automated tests and a temporary DB-status stub. See [Testing §5.1](docs/08-testing-strategy.md#51-phase-1-verification-results-24-dec-2026) for commands and details.

## Technology stack (locked in Phase 1)

Exact versions are pinned in `server/package-lock.json` and `client/package-lock.json`.

- **Frontend:** React 19.3, Vite 8.4, Tailwind CSS 4.3 (`@tailwindcss/vite`), React Router DOM 7.18, Axios 1.23, Framer Motion 15.0, Lucide React 1.96 — JavaScript ESM + JSX.
- **Backend:** Node.js 26, Express 5.3, MongoDB via Mongoose 9.13, Zod 4.6, Helmet 9.0, express-rate-limit 8.7, dotenv 18.0 — JavaScript ESM.
- **Testing & quality:** Vitest 5.1, Supertest 7.3, React Testing Library 16.3, jsdom 31, ESLint 10.17, Prettier 3.10, nodemon 3.1.
- **Tooling:** Git, npm, VS Code. No TypeScript, Redux, TanStack Query, or CORS layer in the MVP baseline (see [Architecture §9](docs/03-architecture.md#9-deliberate-exclusions-and-trade-offs)).

## Repository layout (Phase 1)

```text
Job-Portal/
├── README.md · PRODUCT.md · GLOSSARY.md
├── docs/                       # Phase 0 baseline documentation + ADRs (DESIGN.md pending approval)
├── package.json                # root orchestration scripts only; no root dependencies
├── scripts/dev.mjs             # root `npm run dev` launcher (starts API + SPA, stops both)
├── server/                     # Express REST API
│   ├── src/
│   │   ├── app.js · server.js
│   │   ├── config/             # env.js (Zod validation), database.js (Mongoose connection)
│   │   ├── lib/app-error.js
│   │   ├── middleware/         # request-id, request-logger, require-json, rate-limit, not-found, error-handler
│   │   └── routes/             # index.js, health.routes.js
│   └── tests/                  # config, unit, integration, helpers
└── client/                     # React + Vite SPA
    ├── index.html · vite.config.js · eslint.config.js
    └── src/
        ├── App.jsx · main.jsx
        ├── components/         # ErrorBoundary, layout/ (SiteHeader, SiteFooter), ui/ (Button, Input, EmptyState, Toast)
        ├── context/ · hooks/ · utils/
        ├── layouts/PublicLayout.jsx
        ├── pages/              # Home, Forbidden, NotFound
        ├── routes/AppRoutes.jsx
        ├── services/api.js     # Axios instance + error normalization
        ├── styles/index.css    # Tailwind v4 entry + provisional neutral tokens
        └── test/               # Vitest + RTL setup and tests
```

See [Architecture §8](docs/03-architecture.md#8-planned-repository-layout) for the target structure and Phase 1 deviations.

## Documentation map

| Document | What it answers |
| --- | --- |
| [PRODUCT.md](PRODUCT.md) | Product truth: users, purpose, capabilities, constraints, principles |
| [GLOSSARY.md](GLOSSARY.md) | Canonical domain language for docs, UI, and code |
| [01 · Project Proposal](docs/01-project-proposal.md) | Original project proposal, preserved as the baseline |
| [02 · Requirements](docs/02-requirements.md) | Functional and non-functional requirements, scope boundaries, assumptions |
| [03 · Architecture](docs/03-architecture.md) | System design, backend modules, frontend structure, key flows, repo layout |
| [04 · Data Model](docs/04-data-model.md) | Collections, fields, relationships, indexes, lifecycle rules, invariants |
| [05 · API Specification](docs/05-api-specification.md) | REST endpoints, DTOs, validation, errors, examples |
| [06 · UI/UX Specification](docs/06-ui-ux-specification.md) | Routes, screen requirements, states, accessibility, motion, visual-direction brief |
| [07 · Security & Privacy](docs/07-security-and-privacy.md) | Threat model, auth controls, authorization matrix, upload safety, privacy |
| [08 · Testing Strategy](docs/08-testing-strategy.md) | Test levels, critical scenarios, per-phase testing, release gates |
| [09 · Roadmap & Phases](docs/09-roadmap-and-phases.md) | Phase-by-phase plan, deliverables, exit gates, progress tracker |
| [10 · Setup & Deployment](docs/10-setup-and-deployment.md) | Tooling, environment variables, local setup, deployment runbook |
| [ADR-0001](docs/adr/0001-separate-spa-and-rest-api.md) | SPA + REST API inside a modular monolith |
| [ADR-0002](docs/adr/0002-http-only-cookie-jwt-sessions.md) | JWT sessions stored in HTTP-only cookies |
| [ADR-0003](docs/adr/0003-local-disk-resume-storage.md) | Local-disk resume storage for the MVP |
| [ADR-0004](docs/adr/0004-single-active-resume-with-submitted-copies.md) | One active resume, immutable submitted copies |

## Product at a glance

| Role | Core capabilities |
| --- | --- |
| **Job Seeker** | Register / sign in, edit profile, upload PDF resume, search and filter jobs, save jobs, apply with resume, withdraw, track application status |
| **Recruiter** | Register / sign in, create company profile, create and publish job postings, close / reopen / delete eligible postings, review applicants, move applications through Shortlisted / Hired / Rejected |
| **Administrator** | Seeded account, platform statistics, view and search users, suspend / reactivate accounts, monitor job postings, remove / restore postings, view applications read-only |

> **“Smart” scope:** JobConnect is smart in its search, filtering, and workflow automation. AI matching, chatbots, and resume scoring are **out of scope** for the MVP (see [Requirements §9](docs/02-requirements.md#9-out-of-scope-for-the-mvp)).

## Roadmap at a glance

| Phase | Outcome | Status |
| --- | --- | --- |
| 0 | Documentation baseline | Complete (baseline adopted; assumptions A1–A12 carried forward) |
| 1 | Runnable client/server foundation, tooling, visual direction | In review (foundation built; visual direction awaiting owner approval) |
| 2 | Authentication, roles, protected shells | Not started |
| 3 | Job Seeker profile, resume upload, Recruiter company profile | Not started |
| 4 | Job posting management and public job pages | Not started |
| 5 | Search, filters, pagination, saved jobs, Job Seeker dashboard | Not started |
| 6 | Applications workflow, Recruiter applicant management, dashboards | Not started |
| 7 | Administrator dashboard, user management, job moderation | Not started |
| 8 | Hardening, full test pass, deployment, demo, handover | Not started |

Details, exit gates, and an indicative schedule are in [docs/09-roadmap-and-phases.md](docs/09-roadmap-and-phases.md).

## Phase 1 review checklist

- [x] Git initialized (`main` holds the Phase 0 baseline; Phase 1 work is on `phase/1-foundation`) with `.gitignore`, `.gitattributes`, `.editorconfig`, Prettier config, and `.nvmrc`.
- [x] Server runs with Zod env validation, MongoDB connection helper, security/rate-limit/body-limit baseline, `/api/v1/health`, centralized 404/error envelopes, and tests.
- [x] Client runs with Vite + React + Tailwind tokens, router routes (`/`, `/forbidden`, `/not-found`, unknown → Not Found), Axios instance, base UI primitives, and tests.
- [x] README and docs 03/05/06/08/09/10 updated for Phase 1.
- [ ] **Owner approves the visual direction** → `DESIGN.md` is written and final palette/typography/components are implemented and re-verified.
- [ ] **Live MongoDB check:** `/api/v1/health` returns `200` `"database":"connected"` against a running MongoDB/Atlas instance on a machine where one is available.
- [ ] **Owner accepts the Phase 1 exit gate** (then Phase 2 begins only on explicit request).

## How we work

1. **One phase at a time.** We do not start a phase until the previous phase's exit gate is met.
2. **Documents are the source of truth.** If behavior changes, update the relevant doc before or alongside the code.
3. **Verify every phase.** Each phase ends with runnable checks, a short demo script, and an explicit "done" checklist.
4. **Architecture decisions are recorded.** Hard-to-reverse decisions get a short ADR in `docs/adr/`.
5. **No silent scope creep.** New ideas go to a "Later / out of scope" list and are not built unless you approve them.

## Next step

Review the Phase 1 delivery and approve or adjust the proposed visual direction. Until the direction is approved, the homepage stays on its provisional neutral scaffold tokens and `DESIGN.md` is not created. Phase 2 (authentication) has not been started and will not begin without an explicit go-ahead.
