import { describe, expect, it } from 'vitest';
import { Email } from '@/domain/user/Email';
import { InvalidEmailError } from '@/domain/user/errors';

describe('Email', () => {
  it('normalises to trimmed lower case', () => {
    expect(Email.of('  Alice@Example.COM ').value).toBe('alice@example.com');
  });

  it.each(['', 'plainaddress', 'a@b', '@example.com', 'a b@example.com'])(
    'rejects %j as malformed',
    (raw) => {
      expect(() => Email.of(raw)).toThrow(InvalidEmailError);
    },
  );

  it('treats differently-cased addresses as equal', () => {
    expect(Email.of('Bob@Example.com').equals(Email.of('bob@example.com'))).toBe(true);
  });
});
