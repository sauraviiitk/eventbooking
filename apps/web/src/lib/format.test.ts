import { describe, expect, it } from 'vitest';
import { calendarTile, formatDateTime, formatEventDate, formatPrice, formatRupees } from './format';

describe('formatRupees', () => {
  it.each([
    [499_900, '₹4,999.00'],
    [14_999_900, '₹1,49,999.00'],
    [99_950, '₹999.50'],
    [0, '₹0.00'],
  ])('formats %i paise as %s with Indian digit grouping', (paise, expected) => {
    expect(formatRupees(paise)).toBe(expected);
  });
});

describe('formatPrice', () => {
  it('shows Free for a zero price', () => {
    expect(formatPrice(0)).toBe('Free');
  });

  it('shows rupees otherwise', () => {
    expect(formatPrice(249_900)).toBe('₹2,499.00');
  });
});

describe('formatEventDate', () => {
  it('formats a UTC instant in the viewer zone as "Sun, 24 Jan 2027 · 7:30 PM"', () => {
    expect(formatEventDate('2027-01-24T14:00:00.000Z')).toBe('Sun, 24 Jan 2027 · 7:30 PM');
  });

  it('uses an explicit time zone when given', () => {
    expect(formatEventDate('2027-01-24T14:00:00.000Z', 'UTC')).toBe('Sun, 24 Jan 2027 · 2:00 PM');
  });
});

describe('formatDateTime', () => {
  it('formats a timestamp as "11 Dec 2026, 4:20 PM"', () => {
    expect(formatDateTime('2026-12-11T10:50:00.000Z')).toBe('11 Dec 2026, 4:20 PM');
  });
});

describe('calendarTile', () => {
  it('returns the upper-case month and two-digit day in the viewer zone', () => {
    expect(calendarTile('2027-02-05T20:00:00.000Z')).toEqual({ month: 'FEB', day: '06' });
  });
});
