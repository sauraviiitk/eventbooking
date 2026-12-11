import { describe, expect, it } from 'vitest';
import { InvalidTicketCountError } from '@/domain/booking/errors';
import { TicketCount } from '@/domain/booking/TicketCount';

describe('TicketCount', () => {
  it('accepts a whole number of at least one', () => {
    expect(TicketCount.of(1).value).toBe(1);
    expect(TicketCount.of(6).value).toBe(6);
  });

  it.each([0, -1, 1.5, 'two', '2', null, undefined, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects %j',
    (raw) => {
      expect(() => TicketCount.of(raw)).toThrow(InvalidTicketCountError);
    },
  );
});
