import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  EmailAlreadyRegisteredError,
  InvalidCredentialsError,
  InvalidEmailError,
} from '@/domain/user/errors';
import { HttpError } from '@/interface/http/HttpError';
import { mapError } from '@/interface/http/middleware/errorHandler';

describe('mapError', () => {
  it.each([
    [new InvalidEmailError('x'), 400, 'INVALID_EMAIL'],
    [new EmailAlreadyRegisteredError('a@b.co'), 409, 'EMAIL_TAKEN'],
    [new InvalidCredentialsError(), 401, 'INVALID_CREDENTIALS'],
  ])('maps %s to its status and code', (error, status, code) => {
    const mapped = mapError(error);

    expect(mapped.status).toBe(status);
    expect(mapped.body.error.code).toBe(code);
  });

  it('keeps the domain message and details in the body', () => {
    expect(mapError(new EmailAlreadyRegisteredError('a@b.co')).body).toEqual({
      error: {
        code: 'EMAIL_TAKEN',
        message: 'An account with this email already exists',
        details: { email: 'a@b.co' },
      },
    });
  });

  it('maps HTTP edge errors to their own status', () => {
    expect(mapError(HttpError.forbidden()).status).toBe(403);
    expect(mapError(HttpError.unauthenticated()).status).toBe(401);
  });

  it('maps a validation failure to 400 with the failing paths', () => {
    const result = z.object({ tickets: z.number() }).safeParse({ tickets: 'two' });
    const mapped = mapError(result.error);

    expect(mapped.status).toBe(400);
    expect(mapped.body.error.code).toBe('VALIDATION_FAILED');
    expect(mapped.body.error.details).toEqual({
      issues: [{ path: 'tickets', message: expect.any(String) }],
    });
  });

  it('maps a body-parser JSON error to 400 MALFORMED_JSON', () => {
    const parseError = Object.assign(new SyntaxError('Unexpected token'), {
      type: 'entity.parse.failed',
    });

    expect(mapError(parseError)).toMatchObject({
      status: 400,
      body: { error: { code: 'MALFORMED_JSON' } },
    });
  });

  it('hides unexpected errors behind a generic 500', () => {
    const mapped = mapError(new Error('connection string leaked here'));

    expect(mapped.status).toBe(500);
    expect(mapped.body.error).toEqual({
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong',
      details: {},
    });
  });
});
