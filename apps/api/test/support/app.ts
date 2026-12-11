import type { PrismaClient } from '@prisma/client';
import type { Express } from 'express';
import { createApp } from '@/app';
import { loadEnv } from '@/config/env';
import { buildContainer } from '@/container';
import { silentLogger } from './http';

export const TEST_JWT_SECRET = 'test-secret-test-secret-test-secret-123';

/** The real app wired by the real composition root, on the test database. */
export function buildTestApp(prisma: PrismaClient, env: Record<string, string> = {}): Express {
  const config = loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://unused:unused@localhost:5432/unused',
    JWT_SECRET: TEST_JWT_SECRET,
    BCRYPT_COST: '4',
    AUTH_RATE_LIMIT_MAX: '1000',
    LOG_LEVEL: 'silent',
    ...env,
  });
  return createApp(buildContainer({ env: config, prisma, logger: silentLogger }));
}
