import { Link } from 'react-router-dom';
import { BriefcaseBusiness } from 'lucide-react';

const footerLinks = [
  { to: '/', label: 'Home' },
  { to: '/#how-it-works', label: 'How it works' },
  { to: '/#for-job-seekers', label: 'For Job Seekers' },
  { to: '/#for-recruiters', label: 'For Recruiters' },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Link
              to="/"
              aria-label="JobConnect home"
              className="inline-flex w-fit items-center gap-2.5 rounded-control focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
            >
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center rounded-control bg-accent text-accent-contrast"
              >
                <BriefcaseBusiness className="size-4" />
              </span>
              <span className="text-base font-bold tracking-[-0.03em] text-ink">JobConnect</span>
            </Link>
            <p className="mt-3 text-sm leading-6 text-ink-muted">
              One calm, honest place for Job Seekers to find work and Recruiters to build their
              teams.
            </p>
          </div>

          <nav aria-label="Footer" className="md:min-w-44">
            <h2 className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
              Explore
            </h2>
            <ul className="mt-3 space-y-1">
              {footerLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex min-h-9 items-center rounded-control text-sm font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-9 border-t border-line pt-6 text-sm leading-6 text-ink-muted">
          <p>JobConnect is a BCA internship project. Demo listings are sample data.</p>
          <p className="mt-1">
            Foundation preview: accounts, search, and job listings are not active yet.
          </p>
        </div>
      </div>
    </footer>
  );
}
