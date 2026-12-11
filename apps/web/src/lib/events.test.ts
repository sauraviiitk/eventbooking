import { describe, expect, it } from 'vitest';
import { anEvent } from '@test/support/builders';
import { canBook, canCancel, seatsLabel } from './events';

const now = new Date('2030-01-01T00:00:00.000Z');

describe('canBook', () => {
  it('allows booking an upcoming event with seats left', () => {
    expect(canBook(anEvent({ seatsAvailable: 3 }), now)).toEqual({ allowed: true });
  });

  it('refuses a sold-out event', () => {
    expect(canBook(anEvent({ seatsAvailable: 0 }), now)).toEqual({
      allowed: false,
      reason: 'Sold out',
    });
  });

  it('refuses an event that starts now or has started, even with seats left', () => {
    expect(canBook(anEvent({ startsAt: now.toISOString() }), now)).toEqual({
      allowed: false,
      reason: 'Started',
    });
  });
});

describe('canCancel', () => {
  it('allows cancelling a confirmed booking before the event starts', () => {
    expect(canCancel({ status: 'CONFIRMED', startsAt: '2030-02-01T00:00:00.000Z' }, now)).toBe(
      true,
    );
  });

  it('refuses once the event has started', () => {
    expect(canCancel({ status: 'CONFIRMED', startsAt: now.toISOString() }, now)).toBe(false);
  });

  it('refuses an already cancelled booking', () => {
    expect(canCancel({ status: 'CANCELLED', startsAt: '2030-02-01T00:00:00.000Z' }, now)).toBe(
      false,
    );
  });
});

describe('seatsLabel', () => {
  it.each([
    [0, { text: 'Sold out', tone: 'muted' }],
    [1, { text: 'Only 1 left', tone: 'urgent' }],
    [10, { text: 'Only 10 left', tone: 'urgent' }],
    [11, { text: '11 seats left', tone: 'normal' }],
  ] as const)('labels %i seats', (seats, expected) => {
    expect(seatsLabel(seats)).toEqual(expected);
  });
});
