# Product

<!-- impeccable:product-schema 1 -->

> Draft v0.1 — derived from the project owner's proposal. Items marked **(assumed)** are inferred baselines awaiting confirmation before Phase 1; they are not final until approved.

## Platform

web

## Stack

React.js + Vite + Tailwind CSS + Framer Motion + React Router DOM + Axios (client); Node.js + Express.js + MongoDB + Mongoose (server). Specified by the project owner in the proposal; scaffolded in Phase 1.

## Users

- **Job Seekers (primary):** students, fresh graduates, and early-career professionals looking for internships or full-time roles. They arrive wanting to find relevant openings quickly, apply with minimal friction, and know where each application stands.
- **Recruiters (primary):** small-team hiring contacts who need to present their company, publish openings without a complex ATS, and move applicants through a simple shortlist/hire/reject process.
- **Administrator (secondary):** the platform operator (project owner/internship evaluator) who needs visibility over accounts, job postings, and application activity, and the ability to suspend accounts or remove abusive listings.

## Product Purpose

JobConnect is a centralized, role-based job portal that replaces scattered job information and manual application tracking with one place to discover jobs, apply, and manage hiring. Success means a Job Seeker can go from sign-up to a submitted application in a few minutes, a Recruiter can publish a role and process applicants without training, and the Administrator can see and control platform activity from one dashboard.

## Positioning

A focused, role-based campus and early-career job portal built around a complete, transparent application workflow — discovery, saved jobs, one-submission applications, and recruiter status tracking — without the noise and cost of a general-purpose hiring marketplace. "Smart" refers to search, filtering, and workflow automation; it does not claim AI matching **(assumed)**.

## Operating Context

Built as a BCA internship project, run locally during development, evaluated through a live demo and final report, and deployable as a single Node.js web service with MongoDB Atlas. Users interact through modern desktop and mobile browsers. Demo content (companies, jobs, users, resumes) is seeded or created during evaluation; there is no production customer data at launch.

## Capabilities and Constraints

**Capabilities (MVP):**

- Public browsing of Published Job Postings; account required to apply or save.
- Job Seeker registration, sign-in, profile editing, one active PDF resume, job search/filter/sort/pagination, Saved Jobs, apply with optional cover note, withdrawal, application tracking.
- Recruiter registration, one Company Profile per Recruiter, job posting lifecycle (Draft → Published → Closed; Removed by Administrator), applicant review, and Application Status transitions.
- Administrator seeded account, statistics dashboard, user search/status management (suspend/reactivate), job moderation (remove/restore), and read-only application visibility.

**Constraints and baseline assumptions (assumed, confirm before Phase 1):**

- Single deployable: Express serves the built React SPA in production; Vite proxies `/api` in development. One language (English), one currency list defaulting to INR, annual/monthly salary display only.
- Recruiter ↔ Company Profile is 1:1. Multiple recruiters per company are out of scope.
- Resumes are PDF only, max 5 MB, stored on local disk outside the web root for the MVP; one active resume per Job Seeker; Submitted Resumes on Applications are immutable copies.
- JWT is stored in an HTTP-only cookie with `SameSite=Lax`; no refresh-token rotation, email verification, or password reset in the MVP.
- Application workflow: `submitted → under_review → shortlisted → hired | rejected`, plus `withdrawn` by the Job Seeker from submitted/under_review/shortlisted. One Application per Job Seeker per Job Posting, ever.
- Job Postings may be deleted only while Draft or Closed with zero Applications. Published Postings must be closed first.
- Suspending a Recruiter closes their Published Job Postings; reactivating does not republish them automatically.
- Excluded: AI matching/scoring, chat/messaging, email notifications, payments, interviews scheduling, multi-resume profiles, OAuth, mobile apps, multi-language UI.

## Brand Commitments

- **Name:** JobConnect — Smart Job Portal System.
- **Voice (assumed):** clear, direct, encouraging, professional without being corporate-stiff. Plain action labels and helpful empty/error states.
- **No brand assets exist yet:** no logo, palette, typography, imagery, or tagline supplied. Visual direction is intentionally not locked in this document; it will be shaped and recorded in `DESIGN.md` before UI screens are built in Phase 1/2.

## Evidence on Hand

None. There are no real job postings, companies, user profiles, resumes, testimonials, logos, or usage metrics. Any demo data is fictitious, clearly marked as sample data, and must never be presented as real customer evidence. No claims about user counts or hiring outcomes should be fabricated in the UI.

## Product Principles

1. **The next step is always obvious.** Every screen has one clear primary action and tells the user what to do when there is nothing to show.
2. **Status is never a mystery.** Job Posting states and Application Statuses use consistent labels and visible history; users never guess what changed.
3. **Trust is designed in.** Role-appropriate views, honest salary/company data, private resumes, and clear confirmations for destructive or irreversible actions.
4. **Depth over feature count.** A small set of complete, reliable workflows beats many half-built features.
5. **Useful on any screen.** Mobile-first responsiveness, keyboard access, and low-bandwidth-friendly pages are part of "done", not polish.

## Accessibility & Inclusion

Target **WCAG 2.2 AA** **(assumed baseline)**. The interface must be fully operable by keyboard, expose clear focus states and semantic structure, never rely on color alone for status, announce errors and async results to assistive technology, respect `prefers-reduced-motion`, and keep touch targets comfortably sized on mobile. Automated checks (axe/Lighthouse) supplement manual keyboard and screen-reader smoke checks.
