import type { PrismaClient } from '@prisma/client';
import type { Express } from 'express';
import { createApp } from '@/app';
import type { Clock } from '@/application/ports/Clock';
import { loadEnv } from '@/config/env';
import { buildContainer } from '@/container';
import { FixedClock } from './FixedClock';
import { silentLogger } from './http';

export const TEST_JWT_SECRET = 'test-secret-test-secret-test-secret-123';

interface TestAppOptions {
  env?: Record<string, string>;
  /** Defaults to a FixedClock at FIXED_NOW so dates in tests are deterministic. */
  clock?: Clock;
}

/** The real app wired by the real composition root, on the test database. */
export function buildTestApp(prisma: PrismaClient, options: TestAppOptions = {}): Express {
  const config = loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://unused:unused@localhost:5432/unused',
    JWT_SECRET: TEST_JWT_SECRET,
    BCRYPT_COST: '4',
    AUTH_RATE_LIMIT_MAX: '1000',
    LOG_LEVEL: 'silent',
    ...options.env,
  });
  const clock = options.clock ?? new FixedClock();
  return createApp(buildContainer({ env: config, prisma, logger: silentLogger, clock }));
}
