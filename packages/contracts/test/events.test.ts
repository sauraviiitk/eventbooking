import { describe, expect, it } from 'vitest';
import {
  createEventRequestSchema,
  paginationQuerySchema,
  searchEventsQuerySchema,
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

describe('searchEventsQuerySchema', () => {
  it('parses query-string values and drops blank text filters', () => {
    expect(
      searchEventsQuerySchema.parse({
        q: '  ',
        venue: 'Mumbai',
        category: 'SPORTS',
        minPrice: '100',
        maxPrice: '500',
        page: '2',
      }),
    ).toEqual({
      venue: 'Mumbai',
      category: 'SPORTS',
      minPrice: '100',
      maxPrice: '500',
      page: 2,
      limit: 20,
    });
  });

  it('rejects minPrice greater than maxPrice', () => {
    expect(searchEventsQuerySchema.safeParse({ minPrice: '500', maxPrice: '100' }).success).toBe(
      false,
    );
  });

  it('rejects a from date after the to date', () => {
    const result = searchEventsQuerySchema.safeParse({
      from: '2030-02-01T00:00:00Z',
      to: '2030-01-01T00:00:00Z',
    });

    expect(result.success).toBe(false);
  });

  it('rejects an unknown category', () => {
    expect(searchEventsQuerySchema.safeParse({ category: 'OPERA' }).success).toBe(false);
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
