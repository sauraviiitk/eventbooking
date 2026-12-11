import { randomUUID } from 'node:crypto';
import cors from 'cors';
import express, { type Express, type Router } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { errorHandler, notFoundHandler } from '@/interface/http/middleware/errorHandler';
import { openApiDocument } from '@/interface/http/openapi';

export interface AppDependencies {
  logger: Logger;
  corsOrigins: string[];
  /** Resolves when the database is reachable; rejects otherwise. */
  checkDatabase: () => Promise<void>;
  /** Feature routers mounted under /api, e.g. ['/auth', authRouter]. */
  routers?: ReadonlyArray<readonly [path: string, router: Router]>;
}

/** Builds the Express app without listening, so Supertest can drive it in-process. */
export function createApp(deps: AppDependencies): Express {
  const app = express();
  app.disable('x-powered-by');
  // Render and similar hosts sit behind one proxy; needed for correct client IPs in rate limiting.
  app.set('trust proxy', 1);

  app.use(
    pinoHttp({
      logger: deps.logger,
      genReqId: (req, res) => {
        const incoming = req.headers['x-request-id'];
        const id = typeof incoming === 'string' && incoming ? incoming : randomUUID();
        res.setHeader('x-request-id', id);
        return id;
      },
    }),
  );
  app.use(helmet());
  app.use(cors({ origin: deps.corsOrigins }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      await deps.checkDatabase();
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });

  const docs = openApiDocument();
  app.get('/api/docs/openapi.json', (_req, res) => {
    res.json(docs);
  });
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(docs));

  for (const [path, router] of deps.routers ?? []) {
    app.use(`/api${path}`, router);
  }

  app.use(notFoundHandler);
  app.use(errorHandler(deps.logger));
  return app;
}
