import { delay, http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { server } from './msw/server';
import { aBooking, anEvent } from './support/builders';
import { renderApp } from './support/renderApp';

const ipl = anEvent({ name: 'IPL Final', code: 'IPL-FINAL', category: 'SPORTS' });
const hamlet = anEvent({
  name: 'Hamlet',
  code: 'HAMLET-MUM',
  category: 'THEATRE',
  startsAt: '2020-01-01T14:00:00.000Z',
});
const summary = (e: typeof ipl) => ({
  id: e.id,
  code: e.code,
  name: e.name,
  venue: e.venue,
  category: e.category,
  startsAt: e.startsAt,
});

const confirmed = aBooking({
  tickets: 4,
  unitPricePaise: 350_000,
  totalPricePaise: 1_400_000,
  event: summary(ipl),
});
const cancelled = aBooking({
  status: 'CANCELLED',
  cancelledAt: '2029-12-12T03:35:00.000Z',
  event: { ...summary(ipl), name: 'Bengaluru Jazz Night', code: 'JAZZ-BLR' },
});
const started = aBooking({ event: summary(hamlet) });

function serveBookings(data = [confirmed, cancelled, started]) {
  const requests: URL[] = [];
  server.use(
    http.get('*/api/bookings/me', ({ request }) => {
      requests.push(new URL(request.url));
      return HttpResponse.json({ data, page: 1, limit: 20, total: data.length });
    }),
  );
  return requests;
}

const card = (name: string) => within(screen.getByRole('article', { name }));

describe('my bookings page', () => {
  it('lists bookings with status, totals and the price paid per ticket', async () => {
    serveBookings();
    renderApp('/bookings');

    await screen.findByRole('article', { name: 'IPL Final' });
    expect(card('IPL Final').getByText('Confirmed')).toBeInTheDocument();
    expect(card('IPL Final').getByText('₹14,000.00')).toBeInTheDocument();
    expect(card('IPL Final').getByText('4 tickets · ₹3,500.00 each')).toBeInTheDocument();
    expect(card('IPL Final').getByText('IPL-FINAL')).toBeInTheDocument();
    expect(
      card('Bengaluru Jazz Night').getByText('Cancelled 12 Dec 2029, 9:05 AM'),
    ).toBeInTheDocument();
  });

  it('shows a free booking as Free rather than a zero amount', async () => {
    const devfest = aBooking({
      tickets: 3,
      unitPrice: '0.00',
      unitPricePaise: 0,
      totalPrice: '0.00',
      totalPricePaise: 0,
      event: { ...summary(ipl), name: 'DevFest Hyderabad', code: 'DEVFEST-HYD' },
    });
    serveBookings([devfest]);
    renderApp('/bookings');

    await screen.findByRole('article', { name: 'DevFest Hyderabad' });
    expect(card('DevFest Hyderabad').getByText('3 tickets · Free')).toBeInTheDocument();
    expect(card('DevFest Hyderabad').getByText('Free')).toBeInTheDocument();
    expect(card('DevFest Hyderabad').queryByText('₹0.00')).not.toBeInTheDocument();
  });

  it('offers cancellation only for confirmed bookings of events that have not started', async () => {
    serveBookings();
    renderApp('/bookings');

    await screen.findByRole('article', { name: 'IPL Final' });
    expect(card('IPL Final').getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument();
    expect(
      card('Bengaluru Jazz Night').queryByRole('button', { name: 'Cancel booking' }),
    ).toBeNull();
    expect(card('Hamlet').queryByRole('button', { name: 'Cancel booking' })).toBeNull();
    expect(card('Hamlet').getByText('Event started')).toBeInTheDocument();
  });

  it('filters the list by status', async () => {
    serveBookings();
    renderApp('/bookings');
    await screen.findByRole('article', { name: 'IPL Final' });

    await userEvent.click(screen.getByRole('button', { name: 'Cancelled' }));

    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByRole('article', { name: 'Bengaluru Jazz Night' })).toBeInTheDocument();
  });

  it('cancels after confirmation, shows a toast and reloads the list', async () => {
    const requests = serveBookings();
    let cancelledId: string | undefined;
    server.use(
      http.post('*/api/bookings/:id/cancel', ({ params }) => {
        cancelledId = String(params.id);
        return HttpResponse.json({
          ...confirmed,
          status: 'CANCELLED',
          cancelledAt: '2029-12-13T00:00:00.000Z',
        });
      }),
      http.get('*/api/events', () => HttpResponse.json({ data: [], page: 1, limit: 12, total: 0 })),
    );
    renderApp('/bookings');
    await screen.findByRole('article', { name: 'IPL Final' });

    await userEvent.click(card('IPL Final').getByRole('button', { name: 'Cancel booking' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Cancel this booking?' }));
    expect(dialog.getByText(/You'll release 4 tickets for IPL Final/)).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel booking' }));

    expect(await screen.findByText('Booking cancelled')).toBeInTheDocument();
    expect(screen.getByText('4 seats released')).toBeInTheDocument();
    expect(cancelledId).toBe(confirmed.id);
    await waitFor(() => expect(requests.length).toBeGreaterThan(1));
  });

  it('keeps the booking when the user changes their mind', async () => {
    serveBookings();
    renderApp('/bookings');
    await screen.findByRole('article', { name: 'IPL Final' });

    await userEvent.click(card('IPL Final').getByRole('button', { name: 'Cancel booking' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Keep booking' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('shows the reason when the API refuses the cancellation', async () => {
    serveBookings();
    server.use(
      http.post('*/api/bookings/:id/cancel', () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_ALREADY_STARTED',
              message: 'This event has already started',
              details: {},
            },
          },
          { status: 422 },
        ),
      ),
      http.get('*/api/events', () => HttpResponse.json({ data: [], page: 1, limit: 12, total: 0 })),
    );
    renderApp('/bookings');
    await screen.findByRole('article', { name: 'IPL Final' });

    await userEvent.click(card('IPL Final').getByRole('button', { name: 'Cancel booking' }));
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel booking' }));

    expect(await dialog.findByRole('alert')).toHaveTextContent('This event has already started');
  });

  it('shows "Cancelling…" while the request is in flight', async () => {
    serveBookings();
    server.use(
      http.post('*/api/bookings/:id/cancel', async () => {
        await delay('infinite');
        return HttpResponse.json(confirmed);
      }),
    );
    renderApp('/bookings');
    await screen.findByRole('article', { name: 'IPL Final' });

    await userEvent.click(card('IPL Final').getByRole('button', { name: 'Cancel booking' }));
    await userEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel booking' }),
    );

    expect(await screen.findByRole('button', { name: 'Cancelling…' })).toBeDisabled();
  });

  it('invites a user without bookings to browse events', async () => {
    serveBookings([]);
    renderApp('/bookings');

    expect(await screen.findByRole('heading', { name: 'No bookings yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });

  it('shows skeletons while loading', async () => {
    server.use(
      http.get('*/api/bookings/me', async () => {
        await delay('infinite');
        return HttpResponse.json({});
      }),
    );
    renderApp('/bookings');

    expect(await screen.findByRole('status', { name: 'Loading bookings' })).toBeInTheDocument();
  });
});
