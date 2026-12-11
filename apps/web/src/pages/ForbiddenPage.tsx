import { Lock } from 'lucide-react';
import { Link } from 'react-router';

export function ForbiddenPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-primary-tint text-primary">
        <Lock className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="text-headline-lg">Admins only</h1>
      <p className="text-body-lg text-on-surface-secondary">
        You need an admin account to see this page.
      </p>
      <Link
        to="/"
        className="mt-2 rounded-lg border border-border bg-surface px-4 py-2 text-label-lg text-on-surface hover:bg-background"
      >
        Back to events
      </Link>
    </div>
  );
}
