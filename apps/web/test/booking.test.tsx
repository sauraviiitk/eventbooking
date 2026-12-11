import { delay, http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { server } from './msw/server';
import { eventsHandlers, page } from './msw/events';
import { aBooking, anEvent } from './support/builders';
import { renderApp } from './support/renderApp';

const coldplay = anEvent();
const jazz = anEvent({ name: 'Bengaluru Jazz Night', pricePaise: 99_900, seatsAvailable: 5 });

const apiError = (status: number, code: string, message: string, details = {}) =>
  HttpResponse.json({ error: { code, message, details } }, { status });

async function openBooking(event = coldplay) {
  const { handlers, requests } = eventsHandlers(page([event]));
  server.use(...handlers);
  const view = renderApp('/');
  const card = await screen.findByRole('article', { name: event.name });
  await userEvent.click(within(card).getByRole('button', { name: 'Book tickets' }));
  const dialog = await screen.findByRole('dialog', { name: event.name });
  return { ...view, dialog: within(dialog), eventRequests: requests };
}

describe('book tickets dialog', () => {
  it('shows the event, one ticket and the total', async () => {
    const { dialog } = await openBooking();

    expect(dialog.getByText('DY Patil Stadium, Mumbai')).toBeInTheDocument();
    expect(dialog.getByRole('status')).toHaveTextContent('1');
    expect(dialog.getByLabelText('Total ₹4,999.00')).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Decrease tickets' })).toBeDisabled();
  });

  it('updates the total as tickets change and stops at the seats left', async () => {
    const { dialog } = await openBooking(jazz);
    const plus = dialog.getByRole('button', { name: 'Increase tickets' });

    for (let i = 0; i < 6; i += 1) await userEvent.click(plus);

    expect(dialog.getByRole('status')).toHaveTextContent('5');
    expect(plus).toBeDisabled();
    expect(dialog.getByText('Only 5 seats left')).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Confirm booking · ₹4,995.00' })).toBeEnabled();
  });

  it('books, closes, confirms with a toast and refreshes the seat counts', async () => {
    let body: unknown;
    server.use(
      http.post(`*/api/events/${coldplay.id}/book`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(aBooking({ eventId: coldplay.id, tickets: 2 }), { status: 201 });
      }),
    );
    const { dialog, eventRequests } = await openBooking();

    await userEvent.click(dialog.getByRole('button', { name: 'Increase tickets' }));
    await userEvent.click(dialog.getByRole('button', { name: 'Confirm booking · ₹9,998.00' }));

    expect(await screen.findByText('Booking confirmed')).toBeInTheDocument();
    expect(screen.getByText('2 tickets for Coldplay: Music of the Spheres')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(body).toEqual({ tickets: 2 });
    await waitFor(() => expect(eventRequests.length).toBeGreaterThan(1));
  });

  it('shows "Booking…" and locks the dialog while booking', async () => {
    server.use(
      http.post(`*/api/events/${coldplay.id}/book`, async () => {
        await delay('infinite');
        return HttpResponse.json(aBooking());
      }),
    );
    const { dialog } = await openBooking();

    await userEvent.click(dialog.getByRole('button', { name: /Confirm booking/ }));

    expect(await dialog.findByRole('button', { name: 'Booking…' })).toBeDisabled();
    expect(dialog.getByRole('button', { name: 'Increase tickets' })).toBeDisabled();
  });

  it('explains when someone else took the seats and lowers the ticket count', async () => {
    server.use(
      http.post(`*/api/events/${jazz.id}/book`, () =>
        apiError(409, 'SEATS_UNAVAILABLE', 'Only 2 seats left', { requested: 4, available: 2 }),
      ),
    );
    const { dialog } = await openBooking(jazz);
    const plus = dialog.getByRole('button', { name: 'Increase tickets' });
    for (let i = 0; i < 3; i += 1) await userEvent.click(plus);

    await userEvent.click(dialog.getByRole('button', { name: /Confirm booking/ }));

    const alert = await dialog.findByRole('alert');
    expect(alert).toHaveTextContent('Only 2 seats left');
    expect(alert).toHaveTextContent("Someone booked before you. We've updated the seat count.");
    expect(dialog.getByRole('status')).toHaveTextContent('2');
    expect(dialog.getByLabelText('Total ₹1,998.00')).toBeInTheDocument();
  });

  it('blocks booking once the event has started', async () => {
    server.use(
      http.post(`*/api/events/${coldplay.id}/book`, () =>
        apiError(422, 'EVENT_ALREADY_STARTED', 'This event has already started'),
      ),
    );
    const { dialog } = await openBooking();

    await userEvent.click(dialog.getByRole('button', { name: /Confirm booking/ }));

    expect(await dialog.findByRole('alert')).toHaveTextContent('This event has already started');
    expect(dialog.getByRole('button', { name: /Confirm booking/ })).toBeDisabled();
  });
});
