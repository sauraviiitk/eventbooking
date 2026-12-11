import { describe, expect, it } from 'vitest';
import {
  createEventRequestSchema,
  paginationQuerySchema,
  updateEventRequestSchema,
} from '../src/events';

const valid = {
  code: 'COLDPLAY-MUM',
  name: 'Coldplay Live',
  venue: 'DY Patil Stadium',
  category: 'CONCERT',
  startsAt: '2030-05-01T18:30:00+05:30',
  price: '4999.50',
  seats: 500,
};

describe('createEventRequestSchema', () => {
  it('accepts a valid event and a numeric price', () => {
    expect(createEventRequestSchema.parse(valid).price).toBe('4999.50');
    expect(createEventRequestSchema.parse({ ...valid, price: 750 }).price).toBe('750');
  });

  it.each([
    ['an unknown category', { category: 'OPERA' }],
    ['a date without a time zone', { startsAt: '2030-05-01 18:30' }],
    ['a price with three decimals', { price: '10.999' }],
    ['a negative price', { price: -1 }],
    ['fractional seats', { seats: 1.5 }],
    ['negative seats', { seats: -1 }],
    ['seats as a string', { seats: '10' }],
  ])('rejects %s', (_label, override) => {
    expect(createEventRequestSchema.safeParse({ ...valid, ...override }).success).toBe(false);
  });
});

describe('updateEventRequestSchema', () => {
  it('accepts a partial update and strips seats', () => {
    const parsed = updateEventRequestSchema.parse({ name: 'New name', seats: 10 });

    expect(parsed).toEqual({ name: 'New name' });
  });

  it('rejects an empty update', () => {
    expect(updateEventRequestSchema.safeParse({}).success).toBe(false);
  });
});

describe('paginationQuerySchema', () => {
  it('defaults to page 1 of 20', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it('caps limit at 50', () => {
    expect(paginationQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
  });
});
