import { describe, expect, it } from 'vitest';
import { loginRequestSchema, registerRequestSchema } from '../src/auth';

const valid = { name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' };

describe('registerRequestSchema', () => {
  it('accepts a valid registration and trims the name', () => {
    expect(registerRequestSchema.parse({ ...valid, name: '  Asha Rao ' }).name).toBe('Asha Rao');
  });

  it('strips unknown fields such as role', () => {
    const parsed = registerRequestSchema.parse({ ...valid, role: 'ADMIN' });

    expect(parsed).not.toHaveProperty('role');
  });

  it.each([
    ['a one-letter name', { name: 'A' }],
    ['a malformed email', { email: 'asha.example.com' }],
    ['a password shorter than 8 characters', { password: 'abc123' }],
    ['a password without a digit', { password: 'onlyletters' }],
    ['a password without a letter', { password: '12345678' }],
    ['a password longer than 72 characters', { password: `a1${'x'.repeat(71)}` }],
  ])('rejects %s', (_label, override) => {
    expect(registerRequestSchema.safeParse({ ...valid, ...override }).success).toBe(false);
  });
});

describe('loginRequestSchema', () => {
  it('requires both email and password', () => {
    expect(loginRequestSchema.safeParse({ email: 'asha@example.com' }).success).toBe(false);
    expect(loginRequestSchema.safeParse({ password: 'secret123' }).success).toBe(false);
  });

  it('accepts any non-empty credentials so the server decides validity', () => {
    expect(loginRequestSchema.safeParse({ email: 'x', password: 'y' }).success).toBe(true);
  });
});
