import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { buttonVariants } from '../components/ui/button-styles.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function Forbidden() {
  useDocumentTitle('Access restricted — JobConnect');

  return (
    <section className="mx-auto flex max-w-6xl items-center px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <EmptyState
        icon={Lock}
        eyebrow="Access restricted"
        title="You don’t have access to that page."
        description="This area is reserved for a different account role. If you reached it by mistake, return home and choose the section you need."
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
