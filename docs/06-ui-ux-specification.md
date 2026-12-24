# 06 · UI/UX Specification

| Field | Value |
| --- | --- |
| Status | Draft for review — Phase 0 baseline; visual direction awaiting owner approval |
| Version | 0.1.1 |
| Last updated | 2026-12-24 |
| Related | [Requirements](02-requirements.md), [API Specification](05-api-specification.md), [PRODUCT.md](../PRODUCT.md), [GLOSSARY.md](../GLOSSARY.md) |

This document fixes **what screens must exist, what they must do, and how they must behave**. It deliberately does not lock colors, typography, or a visual motif; that happens in a dedicated visual-direction step before UI screens are built (see §12).

## 1. Experience principles

**Modes:** the public Home page is **Persuade** (help a visitor understand the product and start searching), Job detail is **Read**, and every signed-in screen is **Operate** (fast, predictable task completion). Ambition on Operate screens shows up as clarity, hierarchy, and polish — not decoration.

1. **One primary action per screen.** A screen may have secondary actions, but only one visually dominant next step.
2. **Clarity beats cleverness.** Standard patterns for navigation, forms, filters, dialogs, and tables. Users should never learn a new interaction just to apply for a job.
3. **Trust through honesty.** Real data only: no invented user counts, testimonials, ratings, company logos, or urgency timers. Salary missing means "Not disclosed", not a guess.
4. **States are first-class.** Loading, empty, error, success, permission, and closed/terminal states are designed before a screen is considered done.
5. **Progressive disclosure.** Long forms are grouped into labelled sections; secondary details stay out of the primary path.
6. **Accessible by default.** Keyboard, focus, contrast, semantics, and reduced motion are part of each component's definition of done.
7. **Mobile is not a shrink-wrapped desktop.** Filters become a sheet, tables become cards, navigation becomes a drawer, and primary actions stay reachable.

## 2. Voice and content rules

- **Tone:** warm, direct, encouraging, never salesy or patronizing. Address the User as "you"; label actions with a verb and object ("Save job", "Publish job posting", "Withdraw application").
- **Canonical labels:** use **Job Seeker**, **Recruiter**, **Administrator** for roles (sentence case in UI); **Applicants** for Recruiters viewing Applications; never "candidate".
- **Status labels (exact):**
  - Job Posting: **Draft**, **Published**, **Closed**, **Removed**.
  - Application: **Submitted**, **Under review**, **Shortlisted**, **Hired**, **Rejected**, **Withdrawn**.
  - Account: **Active**, **Suspended**.
- **Status display:** always text + icon/dot + color (never color alone). Use past-tense event copy in history ("Shortlisted by Meera Rao · 24 Dec 2026").
- **Dates:** human-readable `24 Dec 2026`; history may include time. Use the browser's local timezone for display; store UTC.
- **Salary:** `₹6,00,000 – ₹9,00,000 per year` style with currency-aware formatting; missing or null displays "Not disclosed". Compensation is never fabricated.
- **Job descriptions:** render as plain text with preserved paragraph breaks; never inject user HTML. URLs open in a new tab with `rel="noopener noreferrer"`.
- **No placeholder fluff:** no lorem ipsum, fake metrics, fake logos, or "Coming soon" controls that do nothing.
- **Error copy:** say what happened, why if useful, and what to do next; avoid blame ("We couldn't save your changes. Check your connection and try again.").

## 3. Information architecture and navigation

### 3.1 Public header and footer

- **Header:** JobConnect wordmark (left), `Browse jobs`, and when signed out `Sign in` + `Create account`; when signed in, a `Dashboard` link and account menu (name, role badge, Sign out). On mobile, links collapse into a menu button/drawer.
- **Footer:** short product line, links to Browse jobs, Sign in/Create account (or role home), and a plain note: "JobConnect is a BCA internship project. Demo listings are sample data." No newsletter form, social icons, or fake address.
- **Skip link:** "Skip to main content" is the first focusable element on every page.

### 3.2 Signed-in application shell

- **Desktop (≥1024 px):** slim left sidebar with role-specific navigation; top bar with current section context and account menu. Content area is primary.
- **Tablet/mobile (<1024 px):** top bar with menu button, wordmark/context, and account menu; navigation opens in a focus-trapped off-canvas drawer with a close button and Escape support.
- **Role navigation:**
  - **Job Seeker:** Dashboard (`/dashboard`), Browse jobs (`/jobs`), Saved jobs (`/saved-jobs`), Applications (`/applications`), Profile (`/profile`).
  - **Recruiter:** Dashboard (`/recruiter`), Company profile (`/recruiter/company`), Job postings (`/recruiter/jobs`), plus a primary `Post a job` action (`/recruiter/jobs/new`).
  - **Administrator:** Overview (`/admin`), Users (`/admin/users`), Job postings (`/admin/jobs`), Applications (`/admin/applications`).
- Active navigation item uses `aria-current="page"` plus text/visual weight. Account menu includes role label and Sign out. No global search in the app shell; job search is its own surface.

## 4. Routes and guards

| Route | Access | Screen |
| --- | --- | --- |
| `/` | Public | Home with search and latest jobs |
| `/jobs` | Public | Job search and results |
| `/jobs/:id` | Public | Published Job detail (with viewer state for Job Seekers) |
| `/login` | Guest only | Sign in |
| `/register` | Guest only | Create account |
| `/forbidden` | Signed in (or redirected) | Role/permission explanation |
| `/dashboard` | Job Seeker | Job Seeker dashboard |
| `/profile` | Job Seeker | Profile and Resume |
| `/saved-jobs` | Job Seeker | Saved Jobs |
| `/applications` | Job Seeker | My Applications |
| `/applications/:id` | Job Seeker (owner) | Application detail and history |
| `/recruiter` | Recruiter | Recruiter dashboard |
| `/recruiter/company` | Recruiter | Company Profile onboarding/edit |
| `/recruiter/jobs` | Recruiter | Manage own Job Postings |
| `/recruiter/jobs/new` | Recruiter with Company Profile | Create Job Posting (else redirect to company onboarding) |
| `/recruiter/jobs/:id/edit` | Recruiter (owner) | Edit Job Posting |
| `/recruiter/jobs/:id/applicants` | Recruiter (owner) | Applicants for one Job Posting |
| `/recruiter/applications/:id` | Recruiter (owner) | Applicant detail and status actions |
| `/admin` | Administrator | Platform overview |
| `/admin/users` | Administrator | Manage Users |
| `/admin/users/:id` | Administrator | User detail |
| `/admin/jobs` | Administrator | Monitor/moderate Job Postings |
| `/admin/applications` | Administrator | All Applications (read-only) |
| `/admin/applications/:id` | Administrator | Application detail (read-only) |
| `*` | Public | Not Found |

**Guard behavior**

- `GuestRoute`: an authenticated User visiting `/login` or `/register` is sent to the safe `next` path if present; otherwise to their role home.
- `ProtectedRoute`: unauthenticated Users go to `/login?next=<encoded path + search>`; authenticated Users lacking the required role go to `/forbidden` (no role-specific data is rendered).
- `next` is accepted only when it is a same-app absolute path starting with `/` (not `//`), preserving search parameters. Otherwise role home is used.
- If a Recruiter without a Company Profile opens `/recruiter/jobs/new`, redirect to `/recruiter/company?onboarding=1` with an explanation.
- Unknown routes render Not Found with links to Home, Browse jobs, and (if signed in) the User's role home.

## 5. Core user flows

### 5.1 Job Seeker: discover → apply → track

1. Lands on `/` or `/jobs`; searches/filters; opens a job detail.
2. Clicks `Apply now` or `Save job` while signed out → `/login?next=/jobs/:id`; can switch to register while preserving `next`.
3. New Job Seeker lands on `/dashboard` with an onboarding checklist: complete profile, upload Resume, browse jobs. Apply is blocked with a clear prompt until a Resume exists; `Upload resume` deep-links to `/profile#resume`.
4. On job detail, `Apply now` opens an apply dialog or inline panel with resume summary, optional Cover Note, and a confirmation. Success updates `viewer.applied` and offers `View my applications`.
5. Job Seeker tracks statuses in `/applications`, opens detail for history, and can withdraw from eligible statuses with confirmation.

### 5.2 Recruiter: company → publish → review → decide

1. Registers as Recruiter and lands on `/recruiter`; sees a "Create your company profile" onboarding state until completed.
2. Creates Company Profile; returns to dashboard with quick action `Post a job`.
3. Creates a Job Posting; `Save draft` or `Publish` (both validate fields; publish makes it public). Publish success offers `View public page` and `View job postings`.
4. On `/recruiter/jobs`, sees status and applicant counts; opens `Applicants` for a posting.
5. Reviews an Applicant's profile, Cover Note, and Submitted Resume; uses action buttons allowed by the current status; terminal actions ask for confirmation; history updates.

### 5.3 Administrator: observe → manage

1. Signs in with seeded Admin credentials and lands on `/admin` with stats and breakdowns.
2. Searches/filters Users, opens detail, suspends or reactivates (with consequence explanation).
3. Reviews Job Postings, removes or restores as needed.
4. Reviews Applications read-only; downloads a Submitted Resume when needed. No hiring-decision controls appear.

## 6. Screen specifications

Each screen must satisfy its requirements here. "States" lists the non-happy paths that must be designed, not just handled with a browser alert.

### 6.1 Public screens

| Screen | Must include | Primary action | Key states |
| --- | --- | --- | --- |
| **Home** `/` | Compact header; hero with a one-sentence promise and a job search form (keyword + location); category shortcuts linking to filtered `/jobs`; latest 6 Published Job Postings; concise "How it works" for Job Seekers and Recruiters; final account CTA; honest footer | `Search jobs` (submits to `/jobs?q=…&location=…`) | Jobs loading skeleton; empty ("No jobs published yet — check back soon"); jobs load error with retry while search still works |
| **Jobs** `/jobs` | Page title and result count/range; search field, location, category, employment type, work mode, experience level, sort; active filter chips + `Clear all`; responsive results list; pagination; mobile `Filters` button opening a sheet | `View job` on a card (filters update immediately) | Loading skeleton cards; no-results state naming the active filters + `Clear all`; API error with retry and filters preserved; page beyond last shows empty with link to page 1 |
| **Job detail** `/jobs/:id` | Breadcrumb back to Jobs; title, company, location, work mode, employment type, experience level, salary, published date, skills; description, responsibilities, requirements; Company Profile card; action card | Job Seeker: `Apply now` (or state-aware alternative); guest: `Sign in to apply` and `Sign in to save`; Recruiter/Administrator: no apply/save controls | Loading skeleton; 404/closed message; already applied (`Applied` + status + `View application`); saved toggle (revert on failure); apply dialog validation/error; owner Recruiter sees `Manage posting` |
| **Sign in** `/login` | Email, password with show/hide, submit; link to Register preserving `next`; contextual notice when redirected from a protected action; no social login buttons | `Sign in` | Field errors; generic invalid-credentials alert; suspended-account alert; submitting state; rate-limit message |
| **Create account** `/register` | Role choice (Job Seeker / Recruiter) with one-line explanation each; name, email, password with rule hint and show/hide; link to Sign in preserving `next` | `Create account` | Field errors; email-in-use error mapped to email; password-rule feedback; submitting state |
| **Forbidden** `/forbidden` | Plain explanation that the account's role cannot open that page; links to role home and Browse jobs | `Go to my dashboard` | — |
| **Not Found** `*` | Short message; links to Home, Browse jobs, and role home if signed in | `Browse jobs` | — |

**Job detail viewer behavior:** the API returns `viewer: { saved, applied, applicationId, applicationStatus, isOwner }`. The action card uses it directly so a returning Job Seeker never sees an Apply button for an already-submitted Application or a stale Save state, and the owning Recruiter sees `Manage posting` without exposing ownership data publicly.

### 6.2 Job Seeker screens

| Screen | Must include | Primary action | Key states |
| --- | --- | --- | --- |
| **Dashboard** `/dashboard` | Greeting by name; onboarding checklist (profile basics, Resume uploaded, first application) with direct links and completion checks; count cards for Applications and Saved Jobs; latest 3 Applications with statuses; latest 3 Published jobs; link to Browse jobs | Next incomplete onboarding step, otherwise `Browse jobs` | New-user onboarding; profile load error isolated from jobs; empty applications/saved lists with explanatory copy; skeleton cards |
| **Profile** `/profile` | Resume card (current Resume metadata, `Upload resume` / `Replace` / `Download`, PDF + 5 MB hint, deep-link anchor `#resume`); sections: Basic details (name, email read-only, phone, location, headline), Summary, Skills (tag input), Education (repeatable rows), Experience (repeatable rows, Current role toggle), Links (LinkedIn, Portfolio, GitHub); `Save changes`; completeness hint | `Save changes` (Resume upload is independent and immediate) | First-time empty profile with onboarding note; field-level errors and error summary; saving state; unsaved-changes indicator + navigation guard; upload progress/type/size errors; upload success and replacement success; download error |
| **Saved Jobs** `/saved-jobs` | Count and newest-saved-first list of job cards (title, company, location, work mode, type, salary, saved date, status); `Remove` on every card; Closed postings clearly badged with no link/Apply; pagination | `Remove` / `Browse jobs` | Loading skeleton; empty state ("No saved jobs yet…" + `Browse jobs`); closed-saved-job state; error retry; removal failure restores item with toast |
| **My Applications** `/applications` | Status filter (All + six statuses); list of Application cards showing job title, company, location/work mode, applied date, current status badge, last update; `View application`; pagination | `View application` | Loading; empty (no applications) and filtered-empty with `Clear filter`; error retry |
| **Application detail** `/applications/:id` | Back link; job summary (title, company, location, type, work mode, salary) with note if posting is Closed/Removed; current status; Application History timeline (status, actor, date); Cover Note; Submitted Resume download; `Withdraw application` only when allowed | `Withdraw application` when allowed; otherwise `Back to applications` | Loading skeleton; forbidden/not-found; closing/removed job banner; withdraw confirmation, pending, error, success to terminal state; Resume unavailable error; terminal-state explanation (no reapply) |

**Withdraw confirmation copy:** "Withdraw your application for **{Job title}** at **{Company}**? You will no longer be considered for this role, and you cannot reapply to this posting." Actions: `Keep application` (safe) / `Withdraw application` (destructive).

**Apply dialog:** shows job title + company, current Resume filename with `Change resume` link to `/profile#resume`, optional Cover Note textarea with character count (max 1,500), and `Submit application`. If no Resume exists, the dialog becomes an explanatory panel with `Upload resume` (to `/profile#resume`) instead of a form. Duplicate or closed-job errors from the server replace the form with the matching state.

### 6.3 Recruiter screens

| Screen | Must include | Primary action | Key states |
| --- | --- | --- | --- |
| **Dashboard** `/recruiter` | If no Company Profile: onboarding panel explaining that Recruiters need a Company Profile before posting jobs. Otherwise: count cards from `/recruiter/stats` (`Published jobs`, `Total applications`, `Shortlisted`, `Hired`); compact breakdown of drafts/closed and under-review/rejected/withdrawn; quick actions `Post a job`, `View job postings`; latest 5 own Job Postings with status and applicant count; link to all postings | No company: `Create company profile`; otherwise `Post a job` | No company onboarding; loading skeleton; stats error with retry and quick actions still available; no postings yet with CTA; empty recent list |
| **Company profile** `/recruiter/company` | Onboarding heading when `?onboarding=1` or no profile; form: company name, industry, company size, location, website (optional), description with character count; `Create company profile` or `Save changes` | `Create company profile` / `Save changes` | Create vs edit mode; loading; field errors and error summary; name-taken error mapped to name; unsaved-change guard; success toast + return link to dashboard/jobs |
| **Job postings** `/recruiter/jobs` | Header + `Post a job`; status tabs `All / Draft / Published / Closed / Removed`; list showing title, status badge, location, work mode/type, updated date, `Applicants (n)`; row/card actions governed by status; pagination | `Post a job` (or `View applicants` on an active posting) | Loading; no postings at all; filtered empty with `Clear filter`; action pending/disabled; success toast; action error retains the row and explains why |
| **Create / Edit Job Posting** `/recruiter/jobs/new`, `/recruiter/jobs/:id/edit` | Sections: Job basics (title, category, employment type, work mode, experience level, location); Description; Responsibilities (repeatable, optional); Requirements (repeatable, at least 1); Skills (tag input, at least 1); Salary (off = "Not disclosed"; when on: min, max, currency, period). Create: `Save draft` and `Publish job`. Edit: `Save changes`, status badge, removed-read-only notice | Create: `Publish job`; Edit: `Save changes` | No company → redirect with explanation; loading; validation summary + inline errors; API error; saving draft/publishing pending; publish success → public job page with "Your job is live" banner + `Manage posting`; edit success toast; removed posting read-only state; unsaved-change guard |
| **Applicants** `/recruiter/jobs/:id/applicants` | Back link; job title + status badge; status filter tabs/select; list showing applicant name, email, applied date, current status, `View application`; pagination; banner for Closed ("Existing applicants can still be reviewed.") or Removed ("Removed by an administrator. Existing applicants can still be reviewed.") | `View application` | Loading; empty for posting; filtered empty with `Clear filter`; job not found/not owned; API error retry |
| **Applicant detail** `/recruiter/applications/:id` | Back link; header with Applicant name + current status; applicant contact and profile (headline, location, summary, skills, education, experience, links); Cover Note; job summary; Submitted Resume card with download; Application History timeline; status action panel with only allowed transitions; removed-job banner if applicable | Next allowed action (e.g., `Shortlist applicant`, then `Mark as hired`); terminal states show no action | Loading; forbidden/not-found; action pending disables panel; terminal states explained; Resume missing; action error keeps current status and history; success updates status, history, badge, and toast |

**Allowed action buttons on Applicant detail**

| Current status | Visible actions |
| --- | --- |
| Submitted | `Mark under review` (secondary), `Shortlist applicant` (primary), `Reject applicant` (destructive) |
| Under review | `Shortlist applicant` (primary), `Reject applicant` (destructive) |
| Shortlisted | `Mark as hired` (primary), `Reject applicant` (destructive) |
| Hired | None — "This applicant has been hired. This status is final." |
| Rejected | None — "This application has been rejected. This status is final." |
| Withdrawn | None — "The applicant withdrew this application." |

**Terminal confirmations:** Hired — "Mark **{Applicant}** as hired for **{Job title}**? This is final."; Rejected — "Reject **{Applicant}**'s application for **{Job title}**? This is final." Buttons: `Cancel` (safe, focused by default) and the matching destructive/primary action. `Mark under review` and `Shortlist applicant` do not need a modal but still wait for server confirmation.

**Job Posting row actions by status**

| Status | Actions shown |
| --- | --- |
| Draft | `Edit`, `Delete` (confirm) |
| Published | `View public page`, `Edit`, `Applicants (n)`, `Close`, `Delete` hidden |
| Closed | `View public page` hidden; `Edit`, `Applicants (n)`, `Reopen`, `Delete` only when applicant count is 0 (confirm) |
| Removed | `Applicants (n)` only; read-only note that an Administrator removed it |

### 6.4 Administrator screens

| Screen | Must include | Primary action | Key states |
| --- | --- | --- | --- |
| **Overview** `/admin` | Count cards for Job Seekers, Recruiters, Published jobs, Total applications; secondary counts for Suspended accounts, Drafts, Closed, Removed; labelled breakdowns/bars for Job Postings by status and Applications by status (text count always visible, not color-only); "Last 7 days" counts for new Users, Job Postings, Applications; quick links to Users, Jobs, Applications | `Review users` or next relevant management link | Loading skeleton; API error with retry; zero-count dashboard renders honestly with zeros and guidance, no fake trends or deltas |
| **Users** `/admin/users` | Search by name/email, role filter, status filter, active-filter chips + clear; responsive table/cards: name + email, role, status, company name (Recruiters), joined date, `View`; pagination | `View` a User | Loading; empty; filtered empty + clear; error retry; URL-backed filters |
| **User detail** `/admin/users/:id` | Back link; User summary (name, email, role, status, joined); Job Seeker: profile fields + Resume metadata; Recruiter: Company Profile card + Job Posting counts by status; Administrator: basic account info; `Suspend account` for active non-Admins, `Reactivate account` for suspended; Admin targets show no suspend control and a note | `Suspend account` / `Reactivate account` | Loading; not found; suspend confirmation with consequences (for Recruiters: "{published} published job posting(s) will be closed"); pending; success toast mentioning closed postings; error keeps current state |
| **Job postings** `/admin/jobs` | Search (title, company, Recruiter), status filter, active-filter chips; list: title, company, Recruiter name/email, status, applicant count, updated date; actions `View public page` (Published only), `Remove` (Published/Closed, confirm), `Restore` (Removed), `View applications` (links to `/admin/applications?jobId=…`); pagination | `Remove` when moderation is needed; otherwise `View applications` | Loading; empty/filtered empty; action pending; success toast; error retains row; URL-backed filters |
| **Applications** `/admin/applications` | Search by Applicant name/email, status filter, optional job filter parsed from `?jobId=` shown as a removable chip; list: Applicant, job title/company, Recruiter, status, applied date, `View`; read-only notice; pagination | `View` an Application | Loading; empty/filtered empty; invalid `jobId` in URL shows a clear filter error with `Clear filters`; error retry |
| **Application detail** `/admin/applications/:id` | Same content sections as Recruiter Applicant detail (Applicant profile, Cover Note, job, Submitted Resume download, Application History) but **no status action buttons**; persistent read-only notice; back link to Applications | `Back to applications` / `Download resume` | Loading; not found; Resume missing; removed-job banner |

**Administrator confirmation copy:** Remove posting — "Remove **{Job title}** from JobConnect? It will be hidden from public pages and the Recruiter will not be able to edit or republish it. Existing applications are kept. You can restore it later from Removed." Suspend Recruiter — "Suspend **{name}**? They will be signed out immediately and cannot sign in. {n} published job posting(s) will be closed. You can reactivate the account later." Suspend Job Seeker — "Suspend **{name}**? They will be signed out immediately and cannot sign in or apply until reactivated." Buttons: `Cancel` (safe, focused by default) and the matching action.

## 7. Shared component inventory

| Component | Responsibility | Notes / accessibility |
| --- | --- | --- |
| `PublicLayout`, `AppShell` | Header/footer or sidebar/topbar, skip link, main landmark, mobile navigation | One `main` per page; role-aware nav; drawer focus trap + Escape |
| `Button`, `LinkButton`, `IconButton` | Primary, secondary, ghost, destructive variants; pending/disabled states | `type="button"` unless submit; icon-only buttons require `aria-label`; never remove the label while pending without an accessible status |
| `Input`, `Textarea`, `Select`, `Checkbox` | Labelled form controls with hint and error slots | Label is always visible; `aria-invalid` + `aria-describedby`; 16 px minimum text on mobile |
| `TagInput` | Skills entry (type + Enter/comma, remove chip) | Keyboard operable, exposes chips as a labelled list, prevents duplicates, respects max items |
| `RepeatableRows` | Education, experience, responsibilities, requirements | Add/remove buttons named with context; announce added/removed row; stable keys; max limits explained |
| `FileUpload` | PDF choose/replace with size/type hint and current file info | Native file input under a styled label; accept `.pdf,application/pdf`; errors announced; progress not color-only |
| `FormErrorSummary` | Top-of-form summary of invalid fields | `role="alert"`, focus moved on submit; each item links to its field |
| `ConfirmDialog` | Confirmation for destructive/irreversible actions | Focus trap, Escape/cancel, safe action focused first, consequence copy, pending state |
| `Modal` / `Drawer` | Apply dialog, mobile filters, navigation drawer | Portal, scroll lock, focus return, labelled by title, mobile full-width/bottom-sheet presentation |
| `Toast` / `ToastRegion` | Transient success and error feedback | `aria-live="polite"` for success, persistent/dismissible for errors that need action; never the sole error channel |
| `EmptyState`, `ErrorState`, `Skeleton` | Designed loading, empty, and error surfaces | Skeleton mirrors final layout; error includes retry; empty includes next action |
| `JobCard` | Job summary in lists and saved jobs | Entire card not a nested interactive trap: title is the link, separate save button where applicable |
| `StatusBadge` | Job, Application, and Account status labels | Text + icon/dot + color; exact labels from §2 |
| `StatCard`, `BreakdownBar` | Dashboard counts and status breakdowns | Number is real text; bars have text labels/values and are hidden from assistive tech or fully labelled |
| `Pagination` | Page navigation for all lists | Previous/Next + page numbers, disabled states, `aria-current="page"` |
| `ResponsiveList` / `DataTable` | Recruiter/admin lists and applicant lists | Semantic table on larger screens with scoped headers; stacked cards on mobile; no horizontal page scroll |
| `FilterBar` / `JobFilters` | Search, filter chips, clear-all, mobile sheet | Chips remove individual filters; `Clear all` only when active; controls have persistent labels |
| `ApplicationTimeline` | Status history display | Ordered list (`ol`); each item shows status, actor, date; newest last or clearly ordered |
| `CompanyMark`, `Avatar` | Visual identity without logos/photos | Deterministic initials with sufficient contrast; decorative mark hidden from assistive tech |

## 8. Interaction patterns and states

- **Loading:** use layout-matching skeletons for lists, cards, timeline, and forms; reserve space to avoid shifts. Show a small progress indicator for secondary refreshes without replacing stable content. Set `aria-busy="true"` on the updating region. During auth bootstrap, show a minimal full-page loader rather than flashing login.
- **Empty:** always explain what would appear and give the next action. Examples — Saved Jobs: "No saved jobs yet. Save roles you want to revisit and they'll appear here." (`Browse jobs`); Applications: "No applications yet. When you apply, you can track every step here." (`Browse jobs`); Recruiter postings: "No job postings yet. Publish your first role to start receiving applicants." (`Post a job`); Applicants: "No applicants in this view yet."; Admin filtered lists: "No users match these filters." (`Clear filters`).
- **Errors:** section-level errors keep the rest of the page usable and offer `Try again`; form errors preserve everything the User typed; auth errors use the API's user-safe message; a 403 on an action explains the permission without logging the User out. Never show raw error objects, stack traces, or status codes as the main message.
- **Toasts:** bottom-right on desktop, top-center above safe areas on mobile; success auto-dismisses after ~5 seconds; errors needing action stay until dismissed or resolved. Toasts pause on hover/focus and never cover the primary action on small screens. The same error is also visible inline where the action happened.
- **Confirmations:** use `ConfirmDialog` for the actions listed in §6 copy. Safe action receives initial focus; Escape cancels; focus returns to the trigger. Buttons show pending state and ignore repeat clicks. Destructive buttons use destructive styling plus explicit wording (not just color).
- **Forms:** validate on blur and on submit (not aggressively while typing a field for the first time); after a failed submit, show `FormErrorSummary`, focus it, and move focus to the first invalid field when an item is activated. Disable only the submit button while pending; keep inputs readable. Character counters appear for summary, description, cover note, and company description.
- **Filters and search:** filters live in the URL. Desktop changes apply immediately; keyword typing is debounced ~300 ms. Any filter change resets `page` to 1 and cancels stale requests. On mobile, the filter sheet has explicit `Apply filters` and `Reset` actions; active filters show as removable chips above results. The results heading announces the new count politely.
- **Pagination:** always show range and page context ("Showing 1–10 of 42"); changing page scrolls to the results heading and moves focus there. Do not use infinite scroll in the MVP.
- **Saved Job toggle:** optimistic icon/label switch; on failure restore the previous state and show an inline/toast error. On job cards, prevent the toggle click from triggering card navigation.
- **Status actions:** never optimistic. Pending action disables the panel, shows a spinner/label, then updates status badge, action buttons, and history from the server response. On error, leave the existing status/history intact.
- **Session expiry:** on `401` from a protected call, clear auth state, redirect to `/login?next=<current path>` and show "Your session has expired. Sign in again to continue." Public pages stay visible and never auto-redirect on a background 401. A suspended-account response clears the session and shows the suspension message on sign-in.
- **Unsaved changes:** profile, company, and job forms block in-app navigation with a confirmation when dirty; browser-level unload warning is enabled for dirty forms where supported. Successful save resets the dirty state.
- **Permission failures:** wrong-role route access renders `/forbidden` inside the app shell when signed in; owner-only resource failures render the feature's not-found/forbidden state without leaking whether the resource exists.
- **Reduced motion and slow connections:** interactions never wait on animations; skeletons and pending labels remain understandable without motion; large lists load in pages, not all at once.

## 9. Responsive behavior

| Range | Layout behavior |
| --- | --- |
| **360–639 px (mobile)** | Single column; top bar + navigation drawer; filters open in a sheet; job and applicant lists become stacked cards; side-by-side detail columns stack (action card before long content or reachable via a clear CTA); dialogs become full-width or bottom sheets; sticky save/action bar may be used on forms but must not cover fields or the virtual keyboard; tap targets ≥ 44 px; inputs use ≥ 16 px text to avoid browser zoom |
| **640–1023 px (tablet)** | Sidebar remains a drawer until 1024 px; two-column grids where content allows; job detail action card may sit in a second column from ~768 px; tables either fit or become cards below their breakpoint |
| **1024–1439 px (desktop)** | Persistent sidebar; content max-width ~1280 px; job detail two columns with sticky action card; form pages constrained to a readable width (~760–840 px) with optional section navigation |
| **≥1440 px (wide)** | Content stays constrained and centered; no stretched text lines; whitespace grows, not font size or card width |

- Verify at **360, 390, 768, 1024, and 1440 px** widths, at 200% browser zoom, and with long job titles, many skills, and long company names. Text wraps; only excerpts (e.g., `descriptionExcerpt`) truncate, and the full content is available on detail pages.
- No page-level horizontal scrolling. Mobile tables are replaced by card layouts that preserve the same fields and actions.

## 10. Accessibility

Target: **WCAG 2.2 AA**. Automated checks (axe, Lighthouse) are necessary but not sufficient; keyboard and screen-reader smoke tests are part of each UI phase and the Phase 8 audit.

**Structure and navigation**

- Every page has one `<header>`, one `<main id="main-content">`, and one `<footer>` (or equivalent landmarks inside the app shell); the skip link is the first focusable element.
- Exactly one `<h1>` per page; headings descend in order and describe their sections. Document `<title>` updates on route change.
- Route changes move focus to the main region or `<h1>` and the SPA announces the new page context; focus is never left on a removed element.
- Navigation uses real links (`<a>`/`NavLink`) with `aria-current="page"`; buttons perform actions, links navigate.

**Keyboard and focus**

- Every interactive control is reachable and operable with Tab/Shift+Tab, Enter, Space, and arrow keys where expected; no keyboard traps.
- Visible focus ring (≥ 2 px, ≥ 3:1 contrast against adjacent colors) on all focusable elements, including custom chips, cards, tabs, and icon buttons.
- Dialogs, drawers, mobile navigation, and filter sheets trap focus, close on Escape (unless a pending destructive action forbids it), and return focus to the trigger. Initial focus lands on the heading or the safe action, never on a destructive button.
- `TagInput` supports typing, Enter/comma to add, Backspace to remove the last chip, and a visible remove button per chip. Repeatable row controls are real buttons with names like "Remove experience at Acme Corp".
- No drag-only or path-gesture interactions; no hover-only actions.

**Forms and errors**

- Every control has a persistent visible label (placeholders are hints, never labels), optional/required indication in text, and programmatic hints via `aria-describedby`.
- Invalid fields set `aria-invalid="true"` and reference their error message; error messages describe how to fix the problem.
- Submitting an invalid form renders `FormErrorSummary` with `role="alert"` / focus, with links to each field.
- File upload announces the selected/uploaded filename and errors through a live region; accept rules are stated before selection.

**Perception and status**

- Body text contrast ≥ 4.5:1; large text and meaningful UI boundaries/icons ≥ 3:1. Status is conveyed by text and icon/shape, not color alone.
- Toasts and async results use appropriate live regions (`role="status"` / `aria-live="polite"`; urgent errors `role="alert"`), and do not steal focus.
- Result counts after filtering, upload completion, save toggles, and status changes are announced without moving focus unexpectedly.
- Breakdown bars and stat cards expose values as text; decorative marks, icons, and skeletons are `aria-hidden="true"`.
- Semantic tables (when used) have `<caption>`, `<th scope>`, and associated cells; responsive card views keep labels visible for each value.

**Robustness**

- Content remains usable at 320 CSS px width / 400% zoom without two-dimensional scrolling for text-heavy pages.
- Target size: ≥ 24×24 CSS px minimum (WCAG 2.2 AA); this project targets ≥ 44×44 px for primary touch controls.
- No flashing content, autoplaying media, time limits, or motion that cannot be disabled.
- `prefers-reduced-motion` is respected in every animated component (see §11).
- Language is set on `<html lang="en">`; `autocomplete` attributes are used on name, email, and password fields.

**Verification checklist per UI phase**

1. Tab through every screen and action in a sensible order; confirm visible focus and no traps.
2. Operate dialogs, drawers, filters, tag inputs, repeatable rows, and pagination using only the keyboard.
3. Run axe on each new screen and Lighthouse accessibility on core pages (target ≥ 95).
4. Smoke-test with a screen reader (NVDA on Windows and/or VoiceOver) for forms, apply flow, filters, and status updates.
5. Check grayscale/color-blind simulation: statuses and errors remain understandable.
6. Enable reduced motion/OS setting and confirm motion is removed or reduced with no loss of feedback.

## 11. Motion

Motion in JobConnect is **purposeful, brief, and subordinate to the task**. Framer Motion is the single animation library.

| Element | Motion | Duration / behavior |
| --- | --- | --- |
| Dialog / mobile filter sheet / apply dialog | Fade + slight scale (0.98 → 1) or translate-up on mobile; exit fades faster | Enter ~200–260 ms ease-out; exit ~150 ms ease-in; focus management never waits on animation |
| Navigation drawer | Slide from edge + fade scrim | ~220–280 ms ease-out; closes on scrim click/Escape; reduced motion appears instantly |
| Toast | Fade + 8 px translate | Enter ~180 ms, exit ~150 ms; pauses while hovered/focused |
| Page content/list refresh | Subtle fade, optional 8 px upward settle; skeleton → content crossfade | ~180–240 ms; no long staggered entrance on initial load; total stagger ≤ 160 ms if used at all |
| Save toggle | Icon fill/scale micro-interaction | ~120–160 ms; state change also announced via label and toast on error |
| Status badge change | Brief highlight/crossfade after server confirmation | ~180 ms; history update is the source of truth |
| Buttons, cards, nav items | Hover/press feedback using color and small transform (press scale ~0.98) | ~100–150 ms; no layout shift |
| Skeleton loading | Gentle pulse | Opacity only; static under reduced motion |
| Stat cards | No count-up animation | Numbers update immediately; stats are functional data, not decoration |

**Rules**

- Animate only `transform` and `opacity` where possible; avoid animating height, width, top/left, box-shadow, or blur filters. Reserve space for skeletons to prevent layout shift.
- Core content is visible without waiting for an entrance animation; never gate interaction on an animation completing; exiting overlays must not block clicks after close.
- No auto-rotating carousels, marquees, parallax, confetti, scroll-jacking, bouncing buttons, or animated data counters. No animation on high-frequency keyboard-driven interactions (e.g., filter chip removal, pagination).
- Use `useReducedMotion()` (and/or CSS `prefers-reduced-motion`) so every animated component has a reduced variant: transforms removed, durations near zero, opacity changes acceptable, feedback still clear through text/color.
- Motion values are tokens recorded in `DESIGN.md` and shared across components.

## 12. Visual direction — to be locked in Phase 1

**Status (Phase 1, 24 Dec 2026): awaiting explicit owner approval — not locked.** No palette, typeface, logo, or visual motif is final. The Phase 1 review presents a recommended direction grounded in this brief for the owner to approve or adjust; `DESIGN.md` (tokens + component rules) will be written and the client tokens updated only after that approval.

- **Proposed direction (not locked):** a warm, typographic "public noticeboard / civic record" look — paper-toned canvas, ink text, a single confident cobalt accent, decisive type-led hierarchy, minimal shadows, honest placeholders. Final palette, typeface, layout, component, motion, and accessibility details are in the Phase 1 review message and are not yet recorded in `DESIGN.md`.
- **Current client state:** provisional, non-branded neutral scaffold tokens in `client/src/styles/index.css` (neutral slate/blue palette, system UI font, `Button`/`Input`/`EmptyState`/toast foundations, neutral homepage scaffold). These exist so the foundation can run and be tested; they are expected to be replaced when the direction is approved.
- **Tooling note:** the `impeccable` design-engine CLI could not run on the Windows ARM64 build machine (missing runtime DLL / `STATUS_DLL_NOT_FOUND`). The direction was shaped manually against the skill's written guidance and this document's brief; the concept-seed/decision-page tooling was not executed and should be disclosed as such in the Phase 1 review.

**Process**

1. In Phase 1, after docs approval, run a short visual-direction discovery (using the `impeccable` skill's shape/new-work flow) grounded in the real product: three roles, job discovery, applications, and dashboards with no logos or photos.
2. Present the selected direction and record `DESIGN.md`: color tokens (including status semantics), typography scale and font loading, spacing, radii, borders/elevation, icon style, focus ring, motion tokens, and representative component treatments.
3. Get explicit confirmation; only then build UI screens. Until then, Phase 1 uses neutral, low-commitment scaffold styles and no custom brand assets. **Approval log:** 24 Dec 2026 — proposal presented with the Phase 1 review; awaiting owner decision.

**Brand character to express**

- **Trustworthy and warm:** feels like a well-run public noticeboard for real opportunities, not cold enterprise HR software and not a hype-driven marketplace.
- **Clear and contemporary:** strong typographic hierarchy, legible dense lists, confident use of color in small doses, purposeful iconography.
- **Focused on momentum:** search and next actions are visually dominant; secondary information recedes; status and progress are legible at a glance.
- **Human without stock-photo clichés:** works with no company logos or photography — use typographic wordmarks, deterministic initials, and honest content.

**Anti-goals (must avoid)**

- A generic "purple gradient SaaS landing page", glassmorphism everywhere, or 3D blobs with no relation to job seeking.
- A dark, heavy "corporate dashboard" that makes job search feel like accounting software.
- Stock images of handshakes, fake diverse teams, or smiling headset agents presented as real users/companies.
- Fabricated statistics, testimonials, ratings, "trusted by" logo walls, urgency countdowns, or scarcity claims.
- Hidden filters on desktop, unreadable tables on mobile, oversized empty hero areas without search, or dashboards with fake trend deltas and chartjunk.
- Excessive motion, confetti, scroll effects, or hover-only affordances.

**Required qualities before design is approved**

- Every status, error, focus state, disabled state, and primary/secondary/destructive button is specified and visibly distinct, including contrast compliance.
- Typography remains comfortable for long job descriptions, tables, and dense applicant lists; font loading does not shift layout.
- Layout system works at 360 px and 1440 px with the responsive behaviors in §9.
- Color is never the only carrier of status; salary/company/location metadata stays scannable.
- Empty/loading/error states feel designed rather than afterthoughts, and public pages contain no fabricated evidence.
- `DESIGN.md` is consistent with the tokens actually implemented in Tailwind and verified on rendered screens at 360/768/1440 px.




