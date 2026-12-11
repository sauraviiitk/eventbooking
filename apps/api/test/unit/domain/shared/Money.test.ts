import { describe, expect, it } from 'vitest';
import { InvalidMoneyError } from '@/domain/shared/errors';
import { Money } from '@/domain/shared/Money';

describe('Money', () => {
  it.each([
    ['1499', 149900],
    ['1499.5', 149950],
    ['1499.50', 149950],
    ['0.10', 10],
    ['0', 0],
  ])('parses %j rupees into %i paise without floating-point error', (rupees, paise) => {
    expect(Money.fromRupees(rupees).paise).toBe(paise);
  });

  it.each(['-1', '1.234', 'abc', '', '1e3', '.5'])('rejects %j rupees', (rupees) => {
    expect(() => Money.fromRupees(rupees)).toThrow(InvalidMoneyError);
  });

  it.each([-1, 1.5, Number.NaN])('rejects %d paise', (paise) => {
    expect(() => Money.fromPaise(paise)).toThrow(InvalidMoneyError);
  });

  it('formats paise as a two-decimal rupee string', () => {
    expect(Money.fromPaise(149950).toRupees()).toBe('1499.50');
    expect(Money.fromPaise(5).toRupees()).toBe('0.05');
  });

  it('multiplies exactly, so 0.10 x 3 is 0.30', () => {
    expect(Money.fromRupees('0.10').times(3).toRupees()).toBe('0.30');
  });
});
