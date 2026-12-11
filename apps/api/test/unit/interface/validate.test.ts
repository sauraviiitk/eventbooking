import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { errorHandler } from '@/interface/http/middleware/errorHandler';
import { validate, validated } from '@/interface/http/middleware/validate';
import { silentLogger } from '@test/support/http';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.post(
    '/items/:id',
    validate({
      params: z.object({ id: z.string().uuid() }),
      query: z.object({ dryRun: z.coerce.boolean().default(false) }),
      body: z.object({ quantity: z.number().int().positive() }),
    }),
    (req, res) => {
      res.json({
        params: validated(req, 'params'),
        query: validated(req, 'query'),
        body: validated(req, 'body'),
      });
    },
  );
  app.use(errorHandler(silentLogger));
  return app;
}

const ID = '7d1f9a52-3a43-4c42-9f6e-2f5a8c7d6b10';

describe('validate', () => {
  it('passes parsed values to the handler and strips unknown fields', async () => {
    const response = await request(buildApp())
      .post(`/items/${ID}?dryRun=true`)
      .send({ quantity: 2, admin: true });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      params: { id: ID },
      query: { dryRun: true },
      body: { quantity: 2 },
    });
  });

  it('rejects an invalid body with 400 VALIDATION_FAILED', async () => {
    const response = await request(buildApp()).post(`/items/${ID}`).send({ quantity: 0 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(response.body.error.details.issues[0].path).toBe('quantity');
  });

  it('rejects invalid route params', async () => {
    const response = await request(buildApp()).post('/items/not-a-uuid').send({ quantity: 1 });

    expect(response.status).toBe(400);
  });

  it('turns malformed JSON into 400 MALFORMED_JSON', async () => {
    const response = await request(buildApp())
      .post(`/items/${ID}`)
      .set('Content-Type', 'application/json')
      .send('{"quantity": ');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('MALFORMED_JSON');
  });
});
