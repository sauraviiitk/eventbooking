import type { BookingStatusDto, EventDto } from '@event-booking/contracts';

/** At or below this many seats, cards switch to "Only N left" urgency styling. */
export const FEW_SEATS_LEFT = 10;

export type BookingAvailability =
  { allowed: true } | { allowed: false; reason: 'Sold out' | 'Started' };

const hasStarted = (startsAt: string, now: Date) => new Date(startsAt) <= now;

/** Mirrors the API's booking rules so the UI can explain a disabled Book button. */
export function canBook(
  event: Pick<EventDto, 'seatsAvailable' | 'startsAt'>,
  now: Date,
): BookingAvailability {
  if (hasStarted(event.startsAt, now)) return { allowed: false, reason: 'Started' };
  if (event.seatsAvailable === 0) return { allowed: false, reason: 'Sold out' };
  return { allowed: true };
}

/** Only confirmed bookings for events that have not started can be cancelled. */
export function canCancel(
  booking: { status: BookingStatusDto; startsAt: string },
  now: Date,
): boolean {
  return booking.status === 'CONFIRMED' && !hasStarted(booking.startsAt, now);
}

export interface SeatsLabel {
  text: string;
  tone: 'normal' | 'urgent' | 'muted';
}

export function seatsLabel(seatsAvailable: number): SeatsLabel {
  if (seatsAvailable === 0) return { text: 'Sold out', tone: 'muted' };
  if (seatsAvailable <= FEW_SEATS_LEFT)
    return { text: `Only ${seatsAvailable} left`, tone: 'urgent' };
  return { text: `${seatsAvailable} seats left`, tone: 'normal' };
}
