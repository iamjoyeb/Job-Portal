import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BriefcaseBusiness,
  Building2,
  FileText,
  History,
  Info,
  MapPin,
  MessageSquareText,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { buttonVariants } from '../components/ui/button-styles.js';
import { Input } from '../components/ui/Input.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

const roleCards = [
  {
    icon: UserRound,
    label: 'For Job Seekers',
    title: 'Find work with fewer loose ends.',
    description:
      'Build a profile, keep one active PDF resume, search published roles, save interesting openings, and follow every application from submission to decision.',
    link: { to: '/#for-job-seekers', label: 'See the Job Seeker flow' },
  },
  {
    icon: Building2,
    label: 'For Recruiters',
    title: 'Hire with a clear record.',
    description:
      'Create one company profile, publish and manage job postings, review applicants with the resume they submitted, and move decisions through clear stages.',
    link: { to: '/#for-recruiters', label: 'See the Recruiter flow' },
  },
  {
    icon: ShieldCheck,
    label: 'For Administrators',
    title: 'Oversee without overstepping.',
    description:
      'See platform activity, manage accounts, and moderate job postings. Hiring decisions stay with Recruiters and remain read-only for Administrators.',
    link: null,
  },
];

const seekerSteps = [
  {
    title: 'Set up your profile',
    description:
      'Add your experience, skills, education, and links, plus one active PDF resume up to 5 MB.',
  },
  {
    title: 'Search without noise',
    description:
      'Browse published roles and narrow them by location, work mode, employment type, experience, and category.',
  },
  {
    title: 'Apply with your snapshot',
    description:
      'Each application keeps the exact resume and optional cover note you submitted, even if you update your profile later.',
  },
  {
    title: 'Track every change',
    description:
      'Follow the status history on each application and withdraw while it is still active.',
  },
];

const applicationStages = [
  {
    label: 'Submitted',
    description: 'The Recruiter has received your application and resume snapshot.',
  },
  {
    label: 'Under review',
    description: 'Your application is being considered for the role.',
  },
  {
    label: 'Shortlisted',
    description: 'You have moved to the next stage of the hiring process.',
  },
  {
    label: 'Hired or Rejected',
    description: 'The final decision is recorded in your application history.',
  },
];

const recruiterSteps = [
  {
    title: 'Create one company profile',
    description:
      'Your company identity lives in one place and is reused across every job posting you manage.',
  },
  {
    title: 'Draft, publish, and manage roles',
    description:
      'Keep drafts private, publish when a role is ready, and close or reopen postings as hiring needs change.',
  },
  {
    title: 'Review with full context',
    description:
      'Open each applicant’s profile, cover note, submitted resume, and complete application history.',
  },
  {
    title: 'Decide with a clear trail',
    description:
      'Move applicants through allowed statuses. Every change is appended to the application history.',
  },
];

const reviewItems = [
  { icon: UserRound, label: 'Applicant profile and contact details' },
  { icon: FileText, label: 'Submitted Resume snapshot' },
  { icon: MessageSquareText, label: 'Optional Cover Note' },
  { icon: History, label: 'Application History with every status change' },
];

const workflowStages = ['Submitted', 'Under review', 'Shortlisted', 'Hired or Rejected'];

function Eyebrow({ children, tone = 'accent' }) {
  return (
    <p
      className={
        tone === 'light'
          ? 'text-xs font-semibold tracking-[0.14em] text-white/80 uppercase'
          : 'text-xs font-semibold tracking-[0.14em] text-accent uppercase'
      }
    >
      {children}
    </p>
  );
}

export function Home() {
  useDocumentTitle('JobConnect — Smart Job Portal');

  return (
    <>
      <section
        aria-labelledby="hero-heading"
        className="relative overflow-hidden border-b border-line bg-[linear-gradient(180deg,var(--color-surface)_0%,var(--color-canvas)_100%)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 -right-32 size-96 rounded-full bg-accent-soft opacity-80 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-14 lg:px-8 lg:py-24">
          <div>
            <Eyebrow>Job discovery, hiring, and oversight in one place</Eyebrow>

            <h1
              id="hero-heading"
              className="mt-5 max-w-2xl text-balance text-4xl leading-[1.08] font-bold tracking-[-0.045em] text-ink sm:text-5xl lg:text-6xl"
            >
              A clearer path from first search to first day.
            </h1>

            <p className="mt-5 max-w-xl text-pretty text-base leading-7 text-ink-muted sm:text-lg sm:leading-8">
              JobConnect brings honest job listings, structured hiring, and straightforward
              oversight into one calm portal for Job Seekers, Recruiters, and Administrators.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a href="#how-it-works" className={buttonVariants({ size: 'lg' })}>
                See how it works
                <ArrowDown aria-hidden="true" className="size-4" />
              </a>
              <Link
                to="/#for-job-seekers"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-2 text-sm font-semibold text-accent underline decoration-accent/30 underline-offset-4 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Explore Job Seeker tools
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>

            <p className="mt-6 flex max-w-xl items-start gap-2.5 text-sm leading-6 text-ink-muted">
              <Info aria-hidden="true" className="mt-1 size-4 shrink-0 text-accent" />
              <span>
                This is the foundation preview. Accounts, search, and job listings are not active
                yet.
              </span>
            </p>
          </div>

          <div className="rounded-card border border-line bg-canvas p-3 shadow-card sm:p-4">
            <div className="rounded-[0.875rem] border border-line bg-surface p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Eyebrow>Job search preview</Eyebrow>
                  <h2 className="mt-1 text-xl font-semibold tracking-[-0.025em] text-ink">
                    Find your next role
                  </h2>
                </div>
                <span className="rounded-full border border-line bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink-muted">
                  Preview
                </span>
              </div>

              <div className="mt-5 space-y-4">
                <Input
                  id="preview-keyword"
                  label="Role or keyword"
                  placeholder="e.g. Frontend developer"
                  leadingIcon={Search}
                  hint="Search will look across titles, skills, and descriptions."
                  disabled
                />
                <Input
                  id="preview-location"
                  label="Location"
                  placeholder="City or remote"
                  leadingIcon={MapPin}
                  disabled
                />
                <button
                  type="button"
                  disabled
                  aria-describedby="search-preview-note"
                  className={buttonVariants({ size: 'lg', className: 'w-full' })}
                >
                  <Search aria-hidden="true" className="size-4" />
                  Search jobs
                </button>
              </div>

              <p
                id="search-preview-note"
                className="mt-3 flex items-start gap-2 text-sm leading-5 text-ink-muted"
              >
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                <span>Preview only — search turns on when job listings are connected.</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="how-it-works"
        aria-labelledby="how-it-works-heading"
        className="scroll-mt-28 border-b border-line bg-canvas py-16 sm:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <Eyebrow>How it works</Eyebrow>
            <h2
              id="how-it-works-heading"
              className="mt-3 text-balance text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl"
            >
              One shared process. Three clear points of view.
            </h2>
            <p className="mt-4 text-pretty text-base leading-7 text-ink-muted sm:text-lg sm:leading-8">
              Every part of JobConnect is organized around the next useful step for each role,
              without invented metrics, noisy dashboards, or hidden actions.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {roleCards.map((role) => {
              const Icon = role.icon;

              return (
                <article
                  key={role.label}
                  className="flex h-full flex-col rounded-card border border-line bg-surface p-6 shadow-card"
                >
                  <div
                    aria-hidden="true"
                    className="flex size-11 items-center justify-center rounded-control border border-line bg-accent-soft text-accent"
                  >
                    <Icon className="size-5" />
                  </div>
                  <p className="mt-5 text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                    {role.label}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold tracking-[-0.025em] text-ink">
                    {role.title}
                  </h3>
                  <p className="mt-3 flex-1 text-sm leading-6 text-ink-muted">{role.description}</p>

                  {role.link ? (
                    <Link
                      to={role.link.to}
                      className="mt-5 -mx-2 inline-flex min-h-11 w-fit items-center gap-2 rounded-control px-2 text-sm font-semibold text-accent underline decoration-accent/30 underline-offset-4 transition-colors hover:decoration-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                    >
                      {role.link.label}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  ) : null}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="for-job-seekers"
        aria-labelledby="job-seekers-heading"
        className="scroll-mt-28 border-b border-line bg-surface py-16 sm:py-20"
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:items-start lg:gap-14 lg:px-8">
          <div>
            <Eyebrow>For Job Seekers</Eyebrow>
            <h2
              id="job-seekers-heading"
              className="mt-3 text-balance text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl"
            >
              Keep momentum from profile to decision.
            </h2>
            <p className="mt-4 max-w-xl text-pretty text-base leading-7 text-ink-muted">
              A Job Seeker account is built around one simple loop: show what you can do, find
              relevant published roles, and always know where each application stands.
            </p>

            <ol className="mt-8 space-y-5">
              {seekerSteps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-accent-soft text-sm font-bold text-accent"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-ink">{step.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-ink-muted">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-card border border-line bg-canvas p-4 shadow-card sm:p-5">
            <div className="rounded-[0.875rem] border border-line bg-surface p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Eyebrow>Application journey</Eyebrow>
                  <h3 className="mt-1 text-xl font-semibold tracking-[-0.025em] text-ink">
                    Always know where things stand.
                  </h3>
                </div>
                <span className="rounded-full border border-line bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink-muted">
                  Flow preview
                </span>
              </div>

              <ol className="mt-6">
                {applicationStages.map((stage, index) => {
                  const isLast = index === applicationStages.length - 1;

                  return (
                    <li key={stage.label} className="relative flex gap-4 pb-6 last:pb-0">
                      {!isLast ? (
                        <span
                          aria-hidden="true"
                          className="absolute top-8 left-4 h-[calc(100%-1.25rem)] w-px bg-line"
                        />
                      ) : null}
                      <span
                        aria-hidden="true"
                        className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-xs font-bold text-accent"
                      >
                        {index + 1}
                      </span>
                      <div className="pt-0.5">
                        <p className="text-sm font-semibold text-ink">{stage.label}</p>
                        <p className="mt-1 text-sm leading-6 text-ink-muted">{stage.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-6 flex gap-3 rounded-control border border-line bg-surface-subtle p-4 text-sm leading-6 text-ink-muted">
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                <p>
                  <span className="font-semibold text-ink">Withdraw while active.</span> You can
                  withdraw while an application is Submitted, Under review, or Shortlisted.
                  Withdrawal is final.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="for-recruiters"
        aria-labelledby="recruiters-heading"
        className="scroll-mt-28 border-b border-line bg-canvas py-16 sm:py-20"
      >
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)] lg:items-start lg:gap-14 lg:px-8">
          <div className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6 lg:order-1">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Eyebrow>Hiring record preview</Eyebrow>
                <h3 className="mt-1 text-xl font-semibold tracking-[-0.025em] text-ink">
                  Context stays attached to every decision.
                </h3>
              </div>
              <span className="rounded-full border border-line bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink-muted">
                Read-only history
              </span>
            </div>

            <ul className="mt-6 space-y-3">
              {reviewItems.map((item) => {
                const Icon = item.icon;

                return (
                  <li
                    key={item.label}
                    className="flex items-center gap-3 rounded-control border border-line bg-canvas px-4 py-3 text-sm font-medium text-ink"
                  >
                    <span
                      aria-hidden="true"
                      className="flex size-8 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent"
                    >
                      <Icon className="size-4" />
                    </span>
                    {item.label}
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 border-t border-line pt-5">
              <p className="text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase">
                Application stages
              </p>
              <ol className="mt-3 flex flex-wrap gap-2">
                {workflowStages.map((stage, index) => (
                  <li
                    key={stage}
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink"
                  >
                    <span aria-hidden="true" className="text-accent">
                      {index + 1}
                    </span>
                    {stage}
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-sm leading-6 text-ink-muted">
                Every status change is appended to the application history. Terminal decisions keep
                the full record intact.
              </p>
            </div>
          </div>

          <div className="lg:order-2">
            <Eyebrow>For Recruiters</Eyebrow>
            <h2
              id="recruiters-heading"
              className="mt-3 text-balance text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl"
            >
              Publish with care. Review with context.
            </h2>
            <p className="mt-4 max-w-xl text-pretty text-base leading-7 text-ink-muted">
              Recruiters get a focused workspace for their own company profile, job postings, and
              applicants — with a complete record behind every hiring decision.
            </p>

            <ol className="mt-8 space-y-5">
              {recruiterSteps.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full border border-line bg-accent-soft text-sm font-bold text-accent"
                  >
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-ink">{step.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-ink-muted">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-7 flex max-w-xl items-start gap-3 rounded-control border border-line bg-surface p-4 text-sm leading-6 text-ink-muted">
              <BriefcaseBusiness
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-accent"
              />
              <p>
                One active resume belongs to the Job Seeker, while each application keeps the exact
                resume that was submitted for that role.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="next-heading" className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-card border border-accent bg-accent px-6 py-10 text-accent-contrast shadow-card sm:px-10 sm:py-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
            <div className="max-w-2xl">
              <Eyebrow tone="light">Foundation first</Eyebrow>
              <h2
                id="next-heading"
                className="mt-3 text-balance text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
              >
                A trustworthy portal starts with a clear, honest base.
              </h2>
              <p className="mt-3 text-pretty text-base leading-7 text-white/90">
                Accounts, profiles, job postings, and applications will be added in later phases on
                top of this foundation. Until they are live, this preview stays clear about what is
                still being built.
              </p>
            </div>

            <a
              href="#main-content"
              className="mt-6 inline-flex min-h-11 shrink-0 items-center gap-2 rounded-control border border-white/35 bg-white/10 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:mt-0"
            >
              Back to top
              <ArrowUp aria-hidden="true" className="size-4" />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
