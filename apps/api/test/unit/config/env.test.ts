import { describe, expect, it } from 'vitest';
import { loadEnv } from '@/config/env';

const valid = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_SECRET: 'x'.repeat(32),
  CORS_ORIGIN: 'http://localhost:5173,https://events.example.com',
};

describe('loadEnv', () => {
  it('applies defaults for optional settings', () => {
    const env = loadEnv(valid);

    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 3000,
      JWT_EXPIRES_IN: '1h',
      BCRYPT_COST: 12,
      LOG_LEVEL: 'info',
    });
  });

  it('splits CORS_ORIGIN into a list of origins', () => {
    expect(loadEnv(valid).CORS_ORIGIN).toEqual([
      'http://localhost:5173',
      'https://events.example.com',
    ]);
  });

  it('refuses to boot without DATABASE_URL', () => {
    const { DATABASE_URL: _omitted, ...rest } = valid;

    expect(() => loadEnv(rest)).toThrow(/DATABASE_URL/);
  });

  it('refuses a JWT_SECRET shorter than 32 characters', () => {
    expect(() => loadEnv({ ...valid, JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });

  it('refuses a PORT that is not a number', () => {
    expect(() => loadEnv({ ...valid, PORT: 'eighty' })).toThrow(/PORT/);
  });
});
