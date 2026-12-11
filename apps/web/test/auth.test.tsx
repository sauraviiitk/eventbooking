import { delay, http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { session } from '@/lib/session';
import { server } from './msw/server';
import { PRIYA, renderApp } from './support/renderApp';

const apiError = (status: number, code: string, message: string) =>
  HttpResponse.json({ error: { code, message, details: {} } }, { status });

describe('login page', () => {
  it('shows inline errors when submitted empty', async () => {
    renderApp('/login', { as: null });

    await userEvent.click(await screen.findByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
  });

  it('logs in and returns to the page the visitor came from', async () => {
    let body: unknown;
    server.use(
      http.post('*/api/auth/login', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(PRIYA);
      }),
    );
    const { router } = renderApp('/bookings', { as: null });

    await userEvent.type(await screen.findByLabelText(/^Email/), 'priya@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/bookings');
    expect(body).toEqual({ email: 'priya@example.com', password: 'Secret123' });
    expect(session.get()?.user.name).toBe('Priya Sharma');
  });

  it('shows the server message for wrong credentials', async () => {
    server.use(
      http.post('*/api/auth/login', () =>
        apiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password'),
      ),
    );
    renderApp('/login', { as: null });

    await userEvent.type(await screen.findByLabelText(/^Email/), 'priya@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'wrong-pass1');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(session.get()).toBeNull();
  });

  it('disables the button while logging in', async () => {
    server.use(
      http.post('*/api/auth/login', async () => {
        await delay('infinite');
        return HttpResponse.json(PRIYA);
      }),
    );
    renderApp('/login', { as: null });

    await userEvent.type(await screen.findByLabelText(/^Email/), 'priya@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('button', { name: 'Logging in…' })).toBeDisabled();
  });
});

describe('register page', () => {
  it('validates each field inline', async () => {
    renderApp('/register', { as: null });

    await userEvent.type(await screen.findByLabelText(/^Full name/), 'P');
    await userEvent.type(screen.getByLabelText(/^Email/), 'not-an-email');
    await userEvent.type(screen.getByLabelText(/^Password/), 'password');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must contain a digit')).toBeInTheDocument();
  });

  it('ticks the password rules as they are met', async () => {
    renderApp('/register', { as: null });

    await userEvent.type(await screen.findByLabelText(/^Password/), 'abc1');

    expect(screen.getByText('At least 8 characters')).toHaveTextContent('(not yet)');
    expect(screen.getByText('Contains a letter')).toHaveTextContent('(done)');
    expect(screen.getByText('Contains a number')).toHaveTextContent('(done)');
  });

  it('creates the account and signs the user in', async () => {
    server.use(http.post('*/api/auth/register', () => HttpResponse.json(PRIYA, { status: 201 })));
    renderApp('/register', { as: null });

    await userEvent.type(await screen.findByLabelText(/^Full name/), 'Priya Sharma');
    await userEvent.type(screen.getByLabelText(/^Email/), 'priya@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
  });

  it('marks the email field when the address is already registered', async () => {
    server.use(
      http.post('*/api/auth/register', () =>
        apiError(409, 'EMAIL_TAKEN', 'An account with this email already exists'),
      ),
    );
    renderApp('/register', { as: null });

    await userEvent.type(await screen.findByLabelText(/^Full name/), 'Priya Sharma');
    await userEvent.type(screen.getByLabelText(/^Email/), 'priya@example.com');
    await userEvent.type(screen.getByLabelText(/^Password/), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    const email = screen.getByLabelText(/^Email/);
    expect(
      await screen.findByText('An account with this email already exists'),
    ).toBeInTheDocument();
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('link', { name: 'Log in instead' })).toHaveAttribute('href', '/login');
  });
});
