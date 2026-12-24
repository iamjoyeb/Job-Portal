import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SiteHeader } from '../components/layout/SiteHeader.jsx';
import { SiteFooter } from '../components/layout/SiteFooter.jsx';

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

export function PublicLayout() {
  const location = useLocation();
  const mainRef = useRef(null);
  const hasMounted = useRef(false);
  const lastKey = useRef(location.key);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      lastKey.current = location.key;
      return;
    }

    if (location.key === lastKey.current) return;
    lastKey.current = location.key;

    if (location.hash) {
      let targetId = location.hash.slice(1);
      try {
        targetId = decodeURIComponent(targetId);
      } catch {
        // Keep the raw fragment when it is not valid percent-encoding.
      }

      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'start',
        });
        return;
      }
    }

    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.key, location.hash]);

  function handleSkipLink(event) {
    event.preventDefault();
    mainRef.current?.focus({ preventScroll: true });
    mainRef.current?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        onClick={handleSkipLink}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-control focus:border focus:border-line-strong focus:bg-surface focus:px-4 focus:text-sm focus:font-semibold focus:text-ink focus:shadow-card focus:outline-2 focus:outline-offset-2 focus:outline-focus"
      >
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>

      <SiteFooter />
    </div>
  );
}
