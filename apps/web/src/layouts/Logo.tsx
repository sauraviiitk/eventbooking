import { Ticket } from 'lucide-react';
import { cn } from '@/lib/cn';

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={cn(
          'inline-flex h-9 w-9 items-center justify-center rounded-lg',
          inverted ? 'border border-on-primary/20 bg-surface/15' : 'bg-primary text-on-primary',
        )}
      >
        <Ticket className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className={cn('text-headline-sm', inverted ? 'text-on-primary' : 'text-on-surface')}>
        Event Booking
      </span>
    </span>
  );
}
