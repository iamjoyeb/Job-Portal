import { Link } from 'react-router-dom';
import { BriefcaseBusiness } from 'lucide-react';

const navItems = [
  { to: '/#how-it-works', label: 'How it works' },
  { to: '/#for-job-seekers', label: 'Job Seekers' },
  { to: '/#for-recruiters', label: 'Recruiters' },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between md:gap-6 lg:px-8">
        <Link
          to="/"
          aria-label="JobConnect home"
          className="inline-flex w-fit items-center gap-2.5 rounded-control focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
        >
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-control bg-accent text-accent-contrast"
          >
            <BriefcaseBusiness className="size-4" />
          </span>
          <span className="text-lg font-bold tracking-[-0.03em] text-ink">JobConnect</span>
        </Link>

        <nav
          aria-label="Primary"
          className="-mx-1 flex items-center gap-0.5 overflow-x-auto px-1 md:mx-0 md:gap-1 md:overflow-visible"
        >
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-control px-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:px-3"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
