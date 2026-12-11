import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { authenticate, requireRole } from '@/interface/http/middleware/authenticate';
import { errorHandler } from '@/interface/http/middleware/errorHandler';
import { FakeTokenService } from '@test/support/fakes/FakeTokenService';
import { silentLogger } from '@test/support/http';

function buildApp() {
  const app = express();
  const tokens = new FakeTokenService();
  app.get('/me', authenticate(tokens), (req, res) => {
    res.json(req.auth);
  });
  app.get('/admin', authenticate(tokens), requireRole('ADMIN'), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler(silentLogger));
  return app;
}

describe('authenticate', () => {
  it('returns 401 UNAUTHENTICATED without an Authorization header', async () => {
    const response = await request(buildApp()).get('/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns 401 for a non-bearer scheme', async () => {
    const response = await request(buildApp()).get('/me').set('Authorization', 'Basic abc');

    expect(response.status).toBe(401);
  });

  it('returns 401 for an invalid token', async () => {
    const response = await request(buildApp()).get('/me').set('Authorization', 'Bearer bogus');

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Invalid or expired token');
  });

  it('exposes the caller id and role to the handler', async () => {
    const response = await request(buildApp())
      .get('/me')
      .set('Authorization', 'Bearer token:user-1:USER');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: 'user-1', role: 'USER' });
  });
});

describe('requireRole', () => {
  it('returns 403 FORBIDDEN for a USER on an admin route', async () => {
    const response = await request(buildApp())
      .get('/admin')
      .set('Authorization', 'Bearer token:user-1:USER');

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('lets an ADMIN through', async () => {
    const response = await request(buildApp())
      .get('/admin')
      .set('Authorization', 'Bearer token:admin-1:ADMIN');

    expect(response.status).toBe(200);
  });
});
