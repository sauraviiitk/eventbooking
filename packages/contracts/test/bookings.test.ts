import { describe, expect, it } from 'vitest';
import { addSeatsRequestSchema, bookTicketsRequestSchema } from '../src/bookings';

describe('bookTicketsRequestSchema', () => {
  it('accepts a whole number of at least one', () => {
    expect(bookTicketsRequestSchema.parse({ tickets: 2 })).toEqual({ tickets: 2 });
  });

  it.each([0, -1, 1.5, 'two', '2', null])('rejects %j tickets', (tickets) => {
    expect(bookTicketsRequestSchema.safeParse({ tickets }).success).toBe(false);
  });
});

describe('addSeatsRequestSchema', () => {
  it('accepts a positive whole number', () => {
    expect(addSeatsRequestSchema.parse({ seats: 50 })).toEqual({ seats: 50 });
  });

  it.each([0, -5, 2.5, '10'])('rejects %j seats', (seats) => {
    expect(addSeatsRequestSchema.safeParse({ seats }).success).toBe(false);
  });
});
