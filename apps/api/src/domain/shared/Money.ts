import { InvalidMoneyError } from './errors';

const RUPEES_PATTERN = /^(\d{1,9})(?:\.(\d{1,2}))?$/;

/**
 * An amount in integer paise. Floats cannot represent 0.10 exactly, so money is never a float:
 * rupee strings are parsed digit by digit and arithmetic stays in whole paise.
 */
export class Money {
  private constructor(readonly paise: number) {}

  static fromPaise(paise: number): Money {
    if (!Number.isSafeInteger(paise) || paise < 0) {
      throw new InvalidMoneyError(paise);
    }
    return new Money(paise);
  }

  static fromRupees(rupees: string): Money {
    const match = RUPEES_PATTERN.exec(rupees.trim());
    if (!match) {
      throw new InvalidMoneyError(rupees);
    }
    const [, whole = '0', fraction = ''] = match;
    return Money.fromPaise(Number(whole) * 100 + Number(fraction.padEnd(2, '0')));
  }

  times(quantity: number): Money {
    return Money.fromPaise(this.paise * quantity);
  }

  toRupees(): string {
    const whole = Math.floor(this.paise / 100);
    const fraction = String(this.paise % 100).padStart(2, '0');
    return `${whole}.${fraction}`;
  }
}
