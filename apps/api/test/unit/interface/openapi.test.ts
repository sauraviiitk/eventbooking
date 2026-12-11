import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '@/app';
import { silentLogger } from '@test/support/http';

type Operation = { security?: unknown[]; responses: Record<string, unknown> };
type Document = { openapi: string; paths: Record<string, Record<string, Operation>> };

const PUBLIC = [
  ['get', '/api/health'],
  ['post', '/api/auth/register'],
  ['post', '/api/auth/login'],
] as const;

const PROTECTED = [
  ['get', '/api/events'],
  ['get', '/api/events/search'],
  ['post', '/api/events'],
  ['put', '/api/events/{id}'],
  ['delete', '/api/events/{id}'],
  ['post', '/api/events/{id}/book'],
  ['post', '/api/events/{id}/add-seats'],
  ['get', '/api/bookings/me'],
  ['post', '/api/bookings/{id}/cancel'],
] as const;

describe('API documentation', () => {
  const app = createApp({
    logger: silentLogger,
    corsOrigins: [],
    checkDatabase: async () => {},
  });
  let doc: Document;

  beforeAll(async () => {
    const response = await request(app).get('/api/docs/openapi.json');
    expect(response.status).toBe(200);
    doc = response.body;
  });

  it('serves an OpenAPI 3 document', () => {
    expect(doc.openapi).toMatch(/^3\./);
  });

  it.each([...PUBLIC, ...PROTECTED])('documents %s %s', (method, path) => {
    expect(doc.paths[path]?.[method]).toBeDefined();
  });

  it.each(PROTECTED)('marks %s %s as requiring a bearer token', (method, path) => {
    const operation = doc.paths[path]?.[method];
    expect(operation?.security).toEqual([{ bearerAuth: [] }]);
    expect(operation?.responses).toHaveProperty('401');
  });

  it.each(PUBLIC)('leaves %s %s open', (method, path) => {
    expect(doc.paths[path]?.[method]?.security).toBeUndefined();
  });

  it('serves the interactive docs page', async () => {
    const response = await request(app).get('/api/docs/');

    expect(response.status).toBe(200);
    expect(response.text).toContain('swagger-ui');
  });
});
