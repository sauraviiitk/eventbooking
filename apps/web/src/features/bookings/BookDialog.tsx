import type { EventDto } from '@event-booking/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, MapPin, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { bookingsApi, bookingsKeys } from '@/api/bookings';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { Dialog } from '@/components/ui/Dialog';
import { eventsKeys } from '@/features/events/useEvents';
import { cn } from '@/lib/cn';
import { FEW_SEATS_LEFT } from '@/lib/events';
import { formatEventDate, formatPrice, formatRupees } from '@/lib/format';

export interface BookDialogProps {
  event: EventDto;
  onClose: () => void;
}

const stepperButton =
  'flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface text-on-surface hover:bg-background disabled:cursor-not-allowed disabled:opacity-40';

/** Render with key={event.id} so each event starts from one ticket. */
export function BookDialog({ event, onClose }: BookDialogProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState(1);
  // Updated from the server when someone else takes seats first.
  const [seatsLeft, setSeatsLeft] = useState(event.seatsAvailable);
  const [date, time] = formatEventDate(event.startsAt).split(' · ');

  const book = useMutation({
    mutationFn: () => bookingsApi.book(event.id, tickets),
    onSuccess: (booking) => {
      onClose();
      toast.success('Booking confirmed', {
        description: `${booking.tickets} ticket${booking.tickets === 1 ? '' : 's'} for ${event.name}`,
        action: { label: 'View my bookings', onClick: () => navigate('/bookings') },
      });
    },
    onError: (error) => {
      if (error.code === 'SEATS_UNAVAILABLE') {
        const available = Number(error.details.available ?? 0);
        setSeatsLeft(available);
        setTickets(Math.max(1, Math.min(tickets, available)));
      }
    },
    // Seat counts always come from the server, never from a guess.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: eventsKeys.all }),
        queryClient.invalidateQueries({ queryKey: bookingsKeys.all }),
      ]),
  });

  const soldOut = seatsLeft === 0;
  const started = book.error?.code === 'EVENT_ALREADY_STARTED';
  const total = event.pricePaise * tickets;
  const totalLabel = event.pricePaise === 0 ? 'Free' : formatRupees(total);
  const change = (by: number) => {
    book.reset();
    setTickets((t) => Math.min(Math.max(1, t + by), seatsLeft));
  };

  return (
    <Dialog
      open
      onClose={book.isPending ? () => {} : onClose}
      title={event.name}
      eyebrow={<CategoryPill category={event.category} />}
    >
      <div className="flex flex-col gap-1 text-body-md text-on-surface-secondary">
        <p className="inline-flex items-center gap-2">
          <Calendar className="h-4 w-4 text-on-surface-muted" aria-hidden="true" />
          {date}
        </p>
        <p className="inline-flex items-center gap-2">
          <Clock className="h-4 w-4 text-on-surface-muted" aria-hidden="true" />
          {time}
        </p>
        <p className="inline-flex items-center gap-2">
          <MapPin className="h-4 w-4 text-on-surface-muted" aria-hidden="true" />
          {event.venue}
        </p>
      </div>
      <hr className="border-border" />

      {book.error && (
        <Alert title={book.error.message}>
          {book.error.code === 'SEATS_UNAVAILABLE' &&
            (soldOut
              ? 'Someone booked the last seats before you.'
              : "Someone booked before you. We've updated the seat count.")}
        </Alert>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span id="tickets-label" className="text-label-lg">
            Tickets
          </span>
          <span
            className={cn(
              'text-body-sm tabular-nums',
              seatsLeft <= FEW_SEATS_LEFT ? 'text-warning' : 'text-on-surface-secondary',
            )}
          >
            {soldOut
              ? 'Sold out'
              : seatsLeft <= FEW_SEATS_LEFT
                ? `Only ${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left`
                : `${seatsLeft} seats left`}
          </span>
        </div>
        <div
          className="inline-flex items-center gap-3"
          role="group"
          aria-labelledby="tickets-label"
        >
          <button
            type="button"
            aria-label="Decrease tickets"
            className={stepperButton}
            disabled={tickets <= 1 || book.isPending || soldOut}
            onClick={() => change(-1)}
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <output aria-live="polite" className="w-8 text-center text-headline-sm tabular-nums">
            {tickets}
          </output>
          <button
            type="button"
            aria-label="Increase tickets"
            className={stepperButton}
            disabled={tickets >= seatsLeft || book.isPending}
            onClick={() => change(1)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <dl className="flex flex-col gap-2 rounded-lg border border-border bg-background p-4 text-body-md">
        <div className="flex justify-between text-on-surface-secondary">
          <dt>Price per ticket</dt>
          <dd className="tabular-nums">{formatPrice(event.pricePaise)}</dd>
        </div>
        <div className="flex justify-between text-on-surface-secondary">
          <dt>Tickets</dt>
          <dd className="tabular-nums">× {tickets}</dd>
        </div>
        <hr className="border-border" />
        <div className="flex justify-between text-headline-sm">
          <dt>Total</dt>
          <dd className="tabular-nums" aria-label={`Total ${totalLabel}`}>
            {totalLabel}
          </dd>
        </div>
      </dl>

      <footer className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={book.isPending}>
          Cancel
        </Button>
        <Button
          loading={book.isPending}
          loadingText="Booking…"
          disabled={soldOut || started}
          onClick={() => book.mutate()}
        >
          Confirm booking · {totalLabel}
        </Button>
      </footer>
      <p className="text-center text-body-sm text-on-surface-secondary">
        Price is locked in when you book.
      </p>
    </Dialog>
  );
}
