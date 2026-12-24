# JobConnect — Smart Job Portal System

**BCA internship project · MERN stack · Phase 0: Documentation (in review)**

JobConnect is a web-based job portal that connects **Job Seekers** with **Recruiters** through a centralized platform. Job Seekers build a profile, upload a resume, discover jobs, save roles, apply, and track applications. Recruiters create a company profile, publish job postings, and manage applicants. An Administrator oversees accounts, job postings, and platform statistics.

## Current status

- **No application code exists yet.** This repository currently contains planning and design documents only.
- **Phase 0 (Documentation)** is complete and awaiting your review.
- **Phase 1 (Foundation)** starts only after you approve these documents and confirm the assumptions listed in [docs/02-requirements.md](docs/02-requirements.md#10-assumptions-to-confirm).
- Work proceeds one phase at a time; every phase has explicit deliverables, verification steps, and an exit gate.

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
| [10 · Setup & Deployment](docs/10-setup-and-deployment.md) | Planned tooling, environment variables, local setup, deployment runbook |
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

## Technology stack

- **Frontend:** React.js, Vite, Tailwind CSS, Framer Motion, React Router DOM, Axios
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Security & uploads:** JWT, bcrypt, Multer, Helmet, rate limiting
- **Tooling:** Git and GitHub, VS Code, npm

Exact package versions are selected and locked in Phase 1; this documentation intentionally avoids pinning versions that would go stale before scaffolding.

## Planned repository layout

```text
Job-Portal/
├── README.md
├── PRODUCT.md
├── GLOSSARY.md
├── docs/                  # this documentation set
├── client/                # React + Vite SPA (Phase 1+)
└── server/                # Express API + uploads (Phase 1+)
```

See [Architecture §8](docs/03-architecture.md#8-planned-repository-layout) for the full planned structure.

## Roadmap at a glance

| Phase | Outcome | Status |
| --- | --- | --- |
| 0 | Approved documentation baseline | In review |
| 1 | Runnable client/server foundation, tooling, visual direction | Not started |
| 2 | Authentication, roles, protected shells | Not started |
| 3 | Job Seeker profile, resume upload, Recruiter company profile | Not started |
| 4 | Job posting management and public job pages | Not started |
| 5 | Search, filters, pagination, saved jobs, Job Seeker dashboard | Not started |
| 6 | Applications workflow, Recruiter applicant management, dashboards | Not started |
| 7 | Administrator dashboard, user management, job moderation | Not started |
| 8 | Hardening, full test pass, deployment, demo, handover | Not started |

Details, exit gates, and an indicative schedule are in [docs/09-roadmap-and-phases.md](docs/09-roadmap-and-phases.md).

## How we will work

1. **One phase at a time.** We do not start a phase until the previous phase's exit gate is met.
2. **Documents are the source of truth.** If behavior changes, update the relevant doc before or alongside the code.
3. **Verify every phase.** Each phase ends with runnable checks, a short demo script, and an explicit "done" checklist.
4. **Architecture decisions are recorded.** Hard-to-reverse decisions get a short ADR in `docs/adr/`.
5. **No silent scope creep.** New ideas go to a "Later / out of scope" list and are not built unless you approve them.

## Before Phase 1

Phase 0 ends when you confirm the baseline assumptions in [Requirements §10](docs/02-requirements.md#10-assumptions-to-confirm) — especially resume storage, one-company-per-recruiter, public job browsing, and the application status workflow. If any assumption is wrong, we update the docs first, then start Phase 1.

Setup and deployment commands are not runnable yet; the planned runbook is in [docs/10-setup-and-deployment.md](docs/10-setup-and-deployment.md).
