import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { eventsHandlers, page } from './msw/events';
import { server } from './msw/server';
import { anEvent } from './support/builders';
import { renderApp } from './support/renderApp';

const coldplay = anEvent();
const jazz = anEvent({ code: 'JAZZ-BLR', name: 'Bengaluru Jazz Night', seatsAvailable: 5 });
const marathon = anEvent({
  code: 'MARATHON-MUM',
  name: 'Mumbai Half Marathon',
  category: 'SPORTS',
  seatsAvailable: 0,
});

function serveEvents(events = [coldplay, jazz, marathon]) {
  const { handlers, requests } = eventsHandlers(page(events));
  server.use(...handlers);
  return requests;
}

const row = (name: string) => within(screen.getByRole('row', { name: new RegExp(name) }));

describe('admin events page', () => {
  it('lists events in a table with code, price and seats left', async () => {
    serveEvents();
    renderApp('/admin/events', { as: 'ADMIN' });

    await screen.findByRole('table');
    expect(row('Coldplay').getByText('COLDPLAY-MUM')).toBeInTheDocument();
    expect(row('Coldplay').getByText('₹4,999.00')).toBeInTheDocument();
    expect(row('Coldplay').getByText('400')).toBeInTheDocument();
    expect(row('Half Marathon').getByText('Sold out')).toBeInTheDocument();
    expect(
      row('Coldplay').getByRole('link', { name: 'Edit Coldplay: Music of the Spheres' }),
    ).toHaveAttribute('href', `/admin/events/${coldplay.id}/edit`);
  });

  it('searches by name and filters by category through the API', async () => {
    const requests = serveEvents();
    renderApp('/admin/events', { as: 'ADMIN' });
    await screen.findByRole('table');

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Search events by name' }),
      'jazz{Enter}',
    );
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Filter by category' }),
      'CONCERT',
    );

    await waitFor(() => {
      const last = requests.at(-1);
      expect(last?.searchParams.get('q')).toBe('jazz');
      expect(last?.searchParams.get('category')).toBe('CONCERT');
    });
  });

  it('adds seats with a quick-add chip and previews the new total', async () => {
    serveEvents();
    let body: unknown;
    server.use(
      http.post(`*/api/events/${coldplay.id}/add-seats`, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...coldplay, seatsAvailable: 450 });
      }),
    );
    renderApp('/admin/events', { as: 'ADMIN' });
    await screen.findByRole('table');

    await userEvent.click(row('Coldplay').getByRole('button', { name: /Add seats to/ }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Add seats' }));
    expect(dialog.getByText('400 seats left')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: '+50' }));
    expect(dialog.getByText('New total: 450 seats left')).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Add seats' }));

    expect(
      await screen.findByText('Added 50 seats to Coldplay: Music of the Spheres'),
    ).toBeInTheDocument();
    expect(body).toEqual({ seats: 50 });
  });

  it('rejects a seat count that is not a positive whole number', async () => {
    serveEvents();
    renderApp('/admin/events', { as: 'ADMIN' });
    await screen.findByRole('table');

    await userEvent.click(row('Coldplay').getByRole('button', { name: /Add seats to/ }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Add seats' }));
    await userEvent.type(dialog.getByLabelText('Seats to add'), '0');
    await userEvent.click(dialog.getByRole('button', { name: 'Add seats' }));

    expect(
      dialog.getByText('Seats to add must be a whole number of at least 1'),
    ).toBeInTheDocument();
  });

  it('deletes an event after confirmation', async () => {
    const requests = serveEvents();
    let deleted = false;
    server.use(
      http.delete(`*/api/events/${coldplay.id}`, () => {
        deleted = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderApp('/admin/events', { as: 'ADMIN' });
    await screen.findByRole('table');

    await userEvent.click(row('Coldplay').getByRole('button', { name: /^Delete/ }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Delete this event?' }));
    expect(
      dialog.getByText('Coldplay: Music of the Spheres will be removed permanently.'),
    ).toBeInTheDocument();
    await userEvent.click(dialog.getByRole('button', { name: 'Delete event' }));

    expect(await screen.findByText('Event deleted')).toBeInTheDocument();
    expect(deleted).toBe(true);
    expect(requests.length).toBeGreaterThan(1);
  });

  it('explains when an event with confirmed bookings cannot be deleted', async () => {
    serveEvents();
    server.use(
      http.delete(`*/api/events/${coldplay.id}`, () =>
        HttpResponse.json(
          {
            error: {
              code: 'EVENT_HAS_BOOKINGS',
              message: 'This event has confirmed bookings and cannot be deleted',
              details: {},
            },
          },
          { status: 409 },
        ),
      ),
    );
    renderApp('/admin/events', { as: 'ADMIN' });
    await screen.findByRole('table');

    await userEvent.click(row('Coldplay').getByRole('button', { name: /^Delete/ }));
    const dialog = within(await screen.findByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Delete event' }));

    expect(
      await dialog.findByText("This event has confirmed bookings and can't be deleted."),
    ).toBeInTheDocument();
    expect(dialog.queryByRole('button', { name: 'Delete event' })).not.toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });
});
