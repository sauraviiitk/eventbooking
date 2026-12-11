import { describe, expect, it } from 'vitest';
import { EventCode } from '@/domain/event/EventCode';
import { InvalidEventCodeError } from '@/domain/event/errors';

describe('EventCode', () => {
  it('normalises to trimmed upper case', () => {
    expect(EventCode.of('  coldplay-25 ').value).toBe('COLDPLAY-25');
  });

  it.each(['', 'AB', 'A'.repeat(21), 'HAS SPACE', 'BAD_CHAR!', '-LEADING'])('rejects %j', (raw) => {
    expect(() => EventCode.of(raw)).toThrow(InvalidEventCodeError);
  });

  it('treats codes differing only in case as equal', () => {
    expect(EventCode.of('ipl-final').equals(EventCode.of('IPL-FINAL'))).toBe(true);
  });
});
