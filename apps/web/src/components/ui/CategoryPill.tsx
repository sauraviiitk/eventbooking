import type { CategoryDto } from '@event-booking/contracts';
import { CATEGORIES } from '@/lib/categories';
import { cn } from '@/lib/cn';

export function CategoryPill({
  category,
  className,
}: {
  category: CategoryDto;
  className?: string;
}) {
  const { label, Icon, text } = CATEGORIES[category];
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1 rounded-full border border-border bg-surface px-2 py-1 text-label-md text-on-surface',
        className,
      )}
    >
      <Icon className={cn('h-3.5 w-3.5', text)} aria-hidden="true" />
      {label}
    </span>
  );
}
