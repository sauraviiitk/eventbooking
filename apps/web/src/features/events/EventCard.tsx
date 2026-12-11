import type { EventDto } from '@event-booking/contracts';
import { Clock, Flame, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { CATEGORIES } from '@/lib/categories';
import { cn } from '@/lib/cn';
import { canBook, seatsLabel } from '@/lib/events';
import { calendarTile, formatEventDate, formatPrice } from '@/lib/format';

export interface EventCardProps {
  event: EventDto;
  now: Date;
  onBook: (event: EventDto) => void;
}

export function EventCard({ event, now, onBook }: EventCardProps) {
  const { label, Icon, text, gradient } = CATEGORIES[event.category];
  const tile = calendarTile(event.startsAt);
  const seats = seatsLabel(event.seatsAvailable);
  const availability = canBook(event, now);
  const titleId = `event-${event.id}-title`;

  return (
    <article
      aria-labelledby={titleId}
      className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
    >
      <header
        className={cn(
          'relative flex h-24 items-start justify-between bg-gradient-to-br p-4',
          gradient,
        )}
      >
        <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-1 text-label-md text-on-surface">
          <Icon className={cn('h-3.5 w-3.5', text)} aria-hidden="true" />
          {label}
        </span>
        <Icon className="-mt-1 -mr-1 h-14 w-14 text-on-primary/25" aria-hidden="true" />
        <div className="absolute -bottom-5 left-5 flex h-12 w-12 flex-col items-center justify-center rounded-lg border border-border bg-surface shadow-sm">
          <span className={cn('text-label-md leading-none uppercase', text)}>{tile.month}</span>
          <span className="text-headline-sm leading-tight tabular-nums">{tile.day}</span>
        </div>
      </header>
      <div className="flex flex-1 flex-col gap-2 p-5 pt-8">
        <h3 id={titleId} className="line-clamp-2 text-headline-sm">
          {event.name}
        </h3>
        <div className="flex flex-col gap-1 text-body-md text-on-surface-secondary">
          <p className="inline-flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-on-surface-muted" aria-hidden="true" />
            {event.venue}
          </p>
          <p className="inline-flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-on-surface-muted" aria-hidden="true" />
            <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
          </p>
        </div>
        <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
          <span className="rounded-full border border-border bg-background px-2 py-1 text-label-lg tabular-nums">
            {formatPrice(event.pricePaise)}
          </span>
          {seats.tone === 'urgent' ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning-tint px-2 py-1 text-label-md text-warning">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {seats.text}
            </span>
          ) : seats.tone === 'muted' ? (
            <span className="rounded-full bg-border px-2 py-1 text-label-md text-on-surface-secondary">
              {seats.text}
            </span>
          ) : (
            <span className="text-body-sm text-on-surface-secondary tabular-nums">
              {seats.text}
            </span>
          )}
        </div>
      </div>
      <footer className="px-5 pb-5">
        <Button
          className="w-full"
          disabled={!availability.allowed}
          onClick={() => onBook(event)}
          aria-describedby={titleId}
        >
          {availability.allowed ? 'Book tickets' : availability.reason}
        </Button>
      </footer>
    </article>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <Skeleton className="h-24 rounded-none" />
      <div className="flex flex-col gap-3 p-5 pt-8">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
        <div className="flex justify-between border-t border-border pt-3">
          <Skeleton className="h-7 w-20 rounded-full" />
          <Skeleton className="h-5 w-24" />
        </div>
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  );
}
