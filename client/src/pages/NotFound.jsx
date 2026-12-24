import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { buttonVariants } from '../components/ui/button-styles.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function NotFound() {
  useDocumentTitle('Page not found — JobConnect');

  return (
    <section className="mx-auto flex max-w-6xl items-center px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <EmptyState
        icon={Compass}
        eyebrow="404"
        title="We couldn’t find that page."
        description="The address may be mistyped, or the page may not exist yet. Head back home to continue exploring JobConnect."
        titleAs="h1"
        action={
          <>
            <Link to="/" className={buttonVariants()}>
              Back to home
            </Link>
            <Link to="/#how-it-works" className={buttonVariants({ variant: 'secondary' })}>
              See how JobConnect works
            </Link>
          </>
        }
      />
    </section>
  );
}
