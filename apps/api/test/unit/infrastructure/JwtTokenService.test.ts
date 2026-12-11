import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { JwtTokenService } from '@/infrastructure/security/JwtTokenService';

const SECRET = 'a-test-secret-that-is-at-least-32-chars-long';
const tokens = new JwtTokenService(SECRET, '1h');

describe('JwtTokenService', () => {
  it('round-trips the subject and role', () => {
    const token = tokens.issue({ sub: 'user-1', role: 'ADMIN' });

    expect(tokens.verify(token)).toEqual({ sub: 'user-1', role: 'ADMIN' });
  });

  it('puts only sub and role (plus standard timing claims) in the payload', () => {
    const decoded = jwt.decode(tokens.issue({ sub: 'user-1', role: 'USER' })) as object;

    expect(Object.keys(decoded).sort()).toEqual(['exp', 'iat', 'role', 'sub']);
  });

  it('rejects a token signed with another secret', () => {
    const forged = jwt.sign({ role: 'ADMIN' }, 'another-secret-another-secret-12345', {
      subject: 'user-1',
    });

    expect(tokens.verify(forged)).toBeNull();
  });

  it('rejects an expired token', () => {
    const expired = jwt.sign({ role: 'USER', exp: Math.floor(Date.now() / 1000) - 60 }, SECRET, {
      subject: 'user-1',
    });

    expect(tokens.verify(expired)).toBeNull();
  });

  it('rejects a token with an unknown role', () => {
    const odd = jwt.sign({ role: 'ROOT' }, SECRET, { subject: 'user-1' });

    expect(tokens.verify(odd)).toBeNull();
  });

  it('rejects garbage', () => {
    expect(tokens.verify('not.a.jwt')).toBeNull();
  });
});
