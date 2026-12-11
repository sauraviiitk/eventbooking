import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp, type AppDependencies } from '@/app';
import { silentLogger } from '@test/support/http';

function buildApp(overrides: Partial<AppDependencies> = {}) {
  return createApp({
    logger: silentLogger,
    corsOrigins: ['http://localhost:5173'],
    checkDatabase: async () => {},
    ...overrides,
  });
}

describe('app', () => {
  it('reports healthy when the database is reachable', async () => {
    const response = await request(buildApp()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('reports 503 when the database is down', async () => {
    const app = buildApp({
      checkDatabase: async () => {
        throw new Error('connection refused');
      },
    });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
  });

  it('returns 404 ROUTE_NOT_FOUND in the standard error body', async () => {
    const response = await request(buildApp()).get('/api/nope');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'ROUTE_NOT_FOUND', message: 'No route for GET /api/nope', details: {} },
    });
  });

  it('sets security headers and hides the framework', async () => {
    const response = await request(buildApp()).get('/api/health');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('allows the configured origin and no other', async () => {
    const allowed = await request(buildApp())
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    const other = await request(buildApp()).get('/api/health').set('Origin', 'https://evil.test');

    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('echoes a request id for tracing', async () => {
    const response = await request(buildApp()).get('/api/health').set('x-request-id', 'abc-123');

    expect(response.headers['x-request-id']).toBe('abc-123');
  });
});
