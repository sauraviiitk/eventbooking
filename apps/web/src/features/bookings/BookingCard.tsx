import type { BookingDto } from '@event-booking/contracts';
import { CircleCheck, CircleX, Clock, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { CATEGORIES } from '@/lib/categories';
import { cn } from '@/lib/cn';
import { canCancel } from '@/lib/events';
import {
  calendarTile,
  formatDateTime,
  formatEventDate,
  formatPrice,
  formatRupees,
} from '@/lib/format';

export interface BookingCardProps {
  booking: BookingDto;
  now: Date;
  onCancel: (booking: BookingDto) => void;
}

export function BookingCard({ booking, now, onCancel }: BookingCardProps) {
  const event = booking.event;
  const cancelled = booking.status === 'CANCELLED';
  const style = event ? CATEGORIES[event.category] : null;
  const tile = event ? calendarTile(event.startsAt) : null;
  const titleId = `booking-${booking.id}-title`;
  const cancellable = event
    ? canCancel({ status: booking.status, startsAt: event.startsAt }, now)
    : false;

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col justify-between gap-4 rounded-xl border border-border p-6 shadow-sm sm:flex-row sm:items-center',
        cancelled ? 'bg-background shadow-none' : 'bg-surface',
      )}
    >
      <div className="flex items-start gap-4">
        {tile && style && (
          <div
            className={cn(
              'flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-border',
              style.tint,
            )}
            aria-hidden="true"
          >
            <span className="text-label-md leading-none uppercase">{tile.month}</span>
            <span className="text-headline-sm leading-tight tabular-nums">{tile.day}</span>
          </div>
        )}
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={titleId} className="text-headline-sm">
              {event?.name ?? 'Event'}
            </h2>
            {event && (
              <span className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-body-sm text-on-surface-secondary">
                {event.code}
              </span>
            )}
          </div>
          {event && (
            <>
              <p className="inline-flex items-center gap-2 text-body-md text-on-surface-secondary">
                <MapPin className="h-4 w-4 text-on-surface-muted" aria-hidden="true" />
                {event.venue}
              </p>
              <p className="inline-flex items-center gap-2 text-body-md text-on-surface-secondary">
                <Clock className="h-4 w-4 text-on-surface-muted" aria-hidden="true" />
                <time dateTime={event.startsAt}>{formatEventDate(event.startsAt)}</time>
              </p>
            </>
          )}
          <p className="pt-1 text-label-md tabular-nums">
            {booking.tickets} ticket{booking.tickets === 1 ? '' : 's'} ·{' '}
            {booking.unitPricePaise === 0 ? 'Free' : `${formatPrice(booking.unitPricePaise)} each`}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="flex flex-col gap-1 sm:items-end">
          {cancelled ? (
            <span className="inline-flex w-fit items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-label-md text-on-surface-secondary">
              <CircleX className="h-3.5 w-3.5" aria-hidden="true" />
              Cancelled
            </span>
          ) : (
            <span className="inline-flex w-fit items-center gap-1 rounded-full border border-success/30 bg-success-tint px-3 py-1 text-label-md">
              <CircleCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
              Confirmed
            </span>
          )}
          <span className="text-headline-sm tabular-nums">
            {formatRupees(booking.totalPricePaise)}
          </span>
          <span className="text-body-sm text-on-surface-secondary">
            {cancelled && booking.cancelledAt
              ? `Cancelled ${formatDateTime(booking.cancelledAt)}`
              : `Booked ${formatDateTime(booking.bookedAt)}`}
          </span>
        </div>
        {cancellable ? (
          <Button
            variant="danger-outline"
            onClick={() => onCancel(booking)}
            aria-describedby={titleId}
          >
            Cancel booking
          </Button>
        ) : (
          !cancelled && <span className="text-body-sm text-on-surface-muted">Event started</span>
        )}
      </div>
    </article>
  );
}

export function BookingCardSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <Skeleton className="h-14 w-14" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
      <div className="hidden flex-col items-end gap-2 sm:flex">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-6 w-20" />
      </div>
    </div>
  );
}
