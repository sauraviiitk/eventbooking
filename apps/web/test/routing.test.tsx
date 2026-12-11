import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { session } from '@/lib/session';
import { renderApp } from './support/renderApp';

describe('routing and guards', () => {
  it('sends a signed-out visitor to the login page and remembers the destination', async () => {
    const { router } = renderApp('/bookings', { as: null });

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.state).toMatchObject({ from: '/bookings', expired: false });
  });

  it('sends a signed-in user away from the login page', async () => {
    const { router } = renderApp('/login');

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('shows "Admins only" to a regular user on an admin page', async () => {
    renderApp('/admin/events');

    expect(await screen.findByRole('heading', { name: 'Admins only' })).toBeInTheDocument();
  });

  it('lets an admin open the admin pages', async () => {
    renderApp('/admin/events', { as: 'ADMIN' });

    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument();
  });

  it('shows the Admin link to admins only', async () => {
    renderApp('/', { as: 'ADMIN' });
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Admin' })).toBeInTheDocument();
  });

  it('hides the Admin link from regular users', async () => {
    renderApp('/');
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(within(nav).queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'My bookings' })).toBeInTheDocument();
  });

  it('shows a 404 page for an unknown address', async () => {
    renderApp('/nowhere');

    expect(
      await screen.findByRole('heading', { name: "We couldn't find that page" }),
    ).toBeInTheDocument();
  });

  it('logs out back to the login page', async () => {
    const { router } = renderApp('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(screen.queryByText(/session expired/i)).not.toBeInTheDocument();
  });

  it('explains an expired session on the login page', async () => {
    renderApp('/bookings');
    await screen.findByRole('heading', { name: 'My bookings' });

    act(() => session.clear('expired'));

    expect(
      await screen.findByText('Your session expired. Please log in again.'),
    ).toBeInTheDocument();
  });
});
