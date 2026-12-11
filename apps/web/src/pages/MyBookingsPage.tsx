import type { BookingDto, BookingStatusDto } from '@event-booking/contracts';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { CircleAlert, Ticket } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { bookingsApi, bookingsKeys } from '@/api/bookings';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { BookingCard, BookingCardSkeleton } from '@/features/bookings/BookingCard';
import { CancelBookingDialog } from '@/features/bookings/CancelBookingDialog';
import { cn } from '@/lib/cn';

const PAGE_SIZE = 20;
const STATUS_FILTERS: Array<{ value: BookingStatusDto | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export function MyBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const [status, setStatus] = useState<BookingStatusDto | 'ALL'>('ALL');
  const [cancelling, setCancelling] = useState<BookingDto | null>(null);
  const bookings = useQuery({
    queryKey: bookingsKeys.mine(page),
    queryFn: () => bookingsApi.mine(page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });
  const now = new Date();

  let content;
  if (bookings.isPending) {
    content = (
      <div role="status" aria-label="Loading bookings" className="flex flex-col gap-4">
        {Array.from({ length: 3 }, (_, i) => (
          <BookingCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (bookings.isError) {
    content = (
      <EmptyState
        tone="danger"
        Icon={CircleAlert}
        title="We couldn't load your bookings"
        action={
          <Button variant="secondary" onClick={() => bookings.refetch()}>
            Try again
          </Button>
        }
      >
        {bookings.error.message}
      </EmptyState>
    );
  } else if (bookings.data.total === 0) {
    content = (
      <EmptyState
        Icon={Ticket}
        title="No bookings yet"
        action={
          <Link
            to="/"
            className="inline-flex rounded-lg bg-primary px-4 py-2 text-label-lg text-on-primary hover:bg-primary-hover"
          >
            Browse events
          </Link>
        }
      >
        When you book tickets they&apos;ll show up here.
      </EmptyState>
    );
  } else {
    const shown = bookings.data.data.filter((b) => status === 'ALL' || b.status === status);
    const totalPages = Math.max(1, Math.ceil(bookings.data.total / bookings.data.limit));
    content = (
      <>
        {shown.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface p-6 text-center text-body-md text-on-surface-secondary">
            No {status === 'CONFIRMED' ? 'confirmed' : 'cancelled'} bookings on this page.
          </p>
        ) : (
          <ul className="flex flex-col gap-4" aria-label="Bookings">
            {shown.map((booking) => (
              <li key={booking.id}>
                <BookingCard booking={booking} now={now} onCancel={setCancelling} />
              </li>
            ))}
          </ul>
        )}
        <Pagination
          page={bookings.data.page}
          totalPages={totalPages}
          onChange={(n) => setSearchParams(n > 1 ? { page: String(n) } : {})}
        />
      </>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg">My bookings</h1>
          <p className="text-body-md text-on-surface-secondary">Newest first</p>
        </div>
        <div
          role="group"
          aria-label="Filter bookings"
          className="inline-flex rounded-lg border border-border bg-surface p-1"
        >
          {STATUS_FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
              className={cn(
                'rounded-md px-3 py-1 text-label-md',
                status === value
                  ? 'bg-primary text-on-primary'
                  : 'text-on-surface-secondary hover:text-on-surface',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {content}
      {cancelling && (
        <CancelBookingDialog
          key={cancelling.id}
          booking={cancelling}
          onClose={() => setCancelling(null)}
        />
      )}
    </div>
  );
}
