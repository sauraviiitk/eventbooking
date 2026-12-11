import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { server } from '@test/msw/server';
import { api, ApiError, toApiError } from './api';
import { session } from './session';

const priya = {
  token: 'jwt-token',
  user: { id: 'u1', name: 'Priya Sharma', email: 'priya@example.com', role: 'USER' as const },
};

describe('api client', () => {
  beforeEach(() => session.clear());

  it('sends the bearer token of the signed-in user', async () => {
    let authorization: string | null = null;
    server.use(
      http.get('*/api/events', ({ request }) => {
        authorization = request.headers.get('authorization');
        return HttpResponse.json({ data: [], page: 1, limit: 20, total: 0 });
      }),
    );
    session.set(priya);

    await api.get('/events');

    expect(authorization).toBe('Bearer jwt-token');
  });

  it('turns the error body into an ApiError with code, message and details', async () => {
    server.use(
      http.post('*/api/events/e1/book', () =>
        HttpResponse.json(
          {
            error: {
              code: 'SEATS_UNAVAILABLE',
              message: 'Only 2 seats left',
              details: { requested: 3, available: 2 },
            },
          },
          { status: 409 },
        ),
      ),
    );

    const error = await api.post('/events/e1/book', { tickets: 3 }).then(() => null, toApiError);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: 'SEATS_UNAVAILABLE',
      message: 'Only 2 seats left',
      details: { requested: 3, available: 2 },
    });
  });

  it('describes a network failure without a server body', () => {
    expect(toApiError(new Error('Network Error'))).toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
      message: "We couldn't reach the server. Check your connection and try again.",
    });
  });

  it('ends the session as expired when the API rejects the token', async () => {
    server.use(
      http.get('*/api/bookings/me', () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHENTICATED', message: 'Token expired', details: {} } },
          { status: 401 },
        ),
      ),
    );
    session.set(priya);
    let reason: string | undefined;
    session.subscribe((_current, why) => {
      reason = why;
    });

    await api.get('/bookings/me').catch(() => undefined);

    expect(session.get()).toBeNull();
    expect(reason).toBe('expired');
  });

  it('keeps the user signed out without an "expired" notice for a failed login', async () => {
    server.use(
      http.post('*/api/auth/login', () =>
        HttpResponse.json(
          {
            error: {
              code: 'INVALID_CREDENTIALS',
              message: 'Invalid email or password',
              details: {},
            },
          },
          { status: 401 },
        ),
      ),
    );
    let notified = false;
    session.subscribe(() => {
      notified = true;
    });

    const error = await api.post('/auth/login', {}).then(() => null, toApiError);

    expect(error?.code).toBe('INVALID_CREDENTIALS');
    expect(notified).toBe(false);
  });
});
