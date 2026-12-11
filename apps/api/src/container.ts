import type { PrismaClient } from '@prisma/client';
import type { SignOptions } from 'jsonwebtoken';
import type { Logger } from 'pino';
import type { AppDependencies } from '@/app';
import { LoginUser } from '@/application/auth/LoginUser';
import { RegisterUser } from '@/application/auth/RegisterUser';
import type { Env } from '@/config/env';
import { PrismaUserRepository } from '@/infrastructure/prisma/PrismaUserRepository';
import { BcryptPasswordHasher } from '@/infrastructure/security/BcryptPasswordHasher';
import { JwtTokenService } from '@/infrastructure/security/JwtTokenService';
import { AuthController } from '@/interface/http/controllers/AuthController';
import { authRateLimiter } from '@/interface/http/middleware/rateLimit';
import { authRoutes } from '@/interface/http/routes/auth.routes';

export interface ContainerOptions {
  env: Env;
  prisma: PrismaClient;
  logger: Logger;
}

/**
 * Composition root: the only place that knows every concrete class. Each adapter is built once
 * and injected into the use cases that depend on its port.
 */
export function buildContainer({ env, prisma, logger }: ContainerOptions): AppDependencies {
  const users = new PrismaUserRepository(prisma);
  const hasher = new BcryptPasswordHasher(env.BCRYPT_COST);
  const tokens = new JwtTokenService(
    env.JWT_SECRET,
    env.JWT_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
  );

  const authController = new AuthController(
    new RegisterUser(users, hasher, tokens),
    new LoginUser(users, hasher, tokens),
  );

  return {
    logger,
    corsOrigins: env.CORS_ORIGIN,
    checkDatabase: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
    routers: [['/auth', authRoutes(authController, authRateLimiter(env.AUTH_RATE_LIMIT_MAX))]],
  };
}
