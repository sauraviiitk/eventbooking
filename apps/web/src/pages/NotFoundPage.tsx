import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
      <p className="text-[96px] leading-none font-semibold text-primary/20" aria-hidden="true">
        404
      </p>
      <h1 className="text-headline-lg">We couldn't find that page</h1>
      <p className="text-body-lg text-on-surface-secondary">
        The link may be broken or the page may have moved.
      </p>
      <Link
        to="/"
        className="mt-2 rounded-lg bg-primary px-4 py-2 text-label-lg text-on-primary hover:bg-primary-hover"
      >
        Back to events
      </Link>
    </div>
  );
}
