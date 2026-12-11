import type { PrismaClient } from '@prisma/client';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp } from '@test/support/app';
import { createTestPrisma, resetDatabase } from '@test/support/db';

const asha = { name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' };

describe('auth API', () => {
  let prisma: PrismaClient;
  let app: Express;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = buildTestApp(prisma);
  });

  beforeEach(() => resetDatabase(prisma));

  afterAll(() => prisma.$disconnect());

  describe('POST /api/auth/register', () => {
    it('returns 201 with the user and a token, never the password hash', async () => {
      const response = await request(app).post('/api/auth/register').send(asha);

      expect(response.status).toBe(201);
      expect(response.body.user).toEqual({
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'USER',
      });
      expect(response.body.token).toEqual(expect.any(String));
      expect(JSON.stringify(response.body)).not.toMatch(/password/i);
    });

    it('always creates a USER even if the body asks for ADMIN', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...asha, role: 'ADMIN' });

      expect(response.body.user.role).toBe('USER');
    });

    it('stores a bcrypt hash, not the password', async () => {
      await request(app).post('/api/auth/register').send(asha);

      const row = await prisma.user.findUniqueOrThrow({ where: { email: asha.email } });
      expect(row.passwordHash).toMatch(/^\$2[aby]\$/);
    });

    it('returns 400 VALIDATION_FAILED for a weak password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...asha, password: 'short' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_FAILED');
    });

    it('returns 409 EMAIL_TAKEN for an email already registered in another case', async () => {
      await request(app).post('/api/auth/register').send(asha);

      const response = await request(app)
        .post('/api/auth/register')
        .send({ ...asha, email: 'ASHA@example.com' });

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EMAIL_TAKEN');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(asha);
    });

    it('returns 200 with a token for valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: asha.email, password: asha.password });

      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user.email).toBe(asha.email);
    });

    it('returns the same 401 for a wrong password and an unknown email', async () => {
      const wrongPassword = await request(app)
        .post('/api/auth/login')
        .send({ email: asha.email, password: 'wrong-pass1' });
      const unknownEmail = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: asha.password });

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body).toEqual(unknownEmail.body);
    });
  });

  describe('rate limiting', () => {
    it('returns 429 once the attempt limit is reached', async () => {
      const limited = buildTestApp(prisma, { env: { AUTH_RATE_LIMIT_MAX: '2' } });
      const attempt = () =>
        request(limited).post('/api/auth/login').send({ email: 'x@y.co', password: 'nope' });

      await attempt();
      await attempt();
      const third = await attempt();

      expect(third.status).toBe(429);
      expect(third.body.error.code).toBe('TOO_MANY_REQUESTS');
    });
  });
});
