import { cn } from '@/lib/cn';

export interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

/** Up to five page numbers around the current page, with Previous and Next. */
function visiblePages(page: number, totalPages: number): number[] {
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

const stepClasses =
  'rounded-lg border border-border bg-surface px-3 py-2 text-label-md text-on-surface hover:bg-background disabled:cursor-not-allowed disabled:bg-background disabled:text-on-surface-muted';

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"
    >
      <p className="text-body-md text-on-surface-secondary">
        Page {page} of {totalPages}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className={stepClasses}
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Previous
        </button>
        {visiblePages(page, totalPages).map((n) => (
          <button
            key={n}
            type="button"
            aria-current={n === page ? 'page' : undefined}
            aria-label={`Page ${n}`}
            onClick={() => onChange(n)}
            className={cn(
              'hidden h-9 w-9 rounded-lg text-label-md sm:inline-block',
              n === page
                ? 'bg-primary text-on-primary'
                : 'border border-border bg-surface text-on-surface hover:bg-background',
            )}
          >
            {n}
          </button>
        ))}
        <button
          type="button"
          className={stepClasses}
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
