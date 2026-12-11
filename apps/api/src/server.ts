import { PrismaClient } from '@prisma/client';
import { createApp } from '@/app';
import { loadEnv } from '@/config/env';
import { buildContainer } from '@/container';
import { createLogger } from '@/infrastructure/logging/logger';

const env = loadEnv();
const logger = createLogger(env.LOG_LEVEL);
const prisma = new PrismaClient({ datasourceUrl: env.DATABASE_URL });

const app = createApp(buildContainer({ env, prisma, logger }));
const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'API listening');
});

function shutdown(signal: NodeJS.Signals): void {
  logger.info({ signal }, 'Shutting down');
  // Stop accepting connections, let in-flight requests finish, then release the pool.
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
