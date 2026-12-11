import { delay, http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { eventsHandlers, page } from './msw/events';
import { server } from './msw/server';
import { anEvent } from './support/builders';
import { renderApp } from './support/renderApp';

const coldplay = anEvent();

async function fillNewEvent() {
  await userEvent.type(await screen.findByLabelText(/^Event code/), 'coldplay-mum');
  await userEvent.type(screen.getByLabelText(/^Name/), 'Coldplay: Music of the Spheres');
  await userEvent.type(screen.getByLabelText(/^Venue/), 'DY Patil Stadium, Mumbai');
  await userEvent.click(screen.getByRole('radio', { name: 'Concert' }));
  await userEvent.type(screen.getByLabelText(/^Starts at/), '2031-01-24T19:30');
  await userEvent.type(screen.getByLabelText(/^Ticket price/), '4999');
  await userEvent.type(screen.getByLabelText(/^Total seats/), '400');
}

describe('create event page', () => {
  it('creates the event and returns to the events list', async () => {
    let body: unknown;
    server.use(
      http.post('*/api/events', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(coldplay, { status: 201 });
      }),
    );
    const { router } = renderApp('/admin/events/new', { as: 'ADMIN' });

    await fillNewEvent();
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText('Created Coldplay: Music of the Spheres')).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/events'));
    expect(body).toEqual({
      code: 'COLDPLAY-MUM',
      name: 'Coldplay: Music of the Spheres',
      venue: 'DY Patil Stadium, Mumbai',
      category: 'CONCERT',
      startsAt: '2031-01-24T14:00:00.000Z',
      price: '4999',
      seats: 400,
    });
  });

  it('shows inline errors before sending anything', async () => {
    renderApp('/admin/events/new', { as: 'ADMIN' });

    await userEvent.type(await screen.findByLabelText(/^Event code/), 'AB');
    await userEvent.type(screen.getByLabelText(/^Ticket price/), '12.345');
    await userEvent.type(screen.getByLabelText(/^Starts at/), '2020-01-01T10:00');
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByText('Code must be at least 3 characters')).toBeInTheDocument();
    expect(
      screen.getByText('Price must be a non-negative amount with at most 2 decimals'),
    ).toBeInTheDocument();
    expect(screen.getByText('An event must start in the future')).toBeInTheDocument();
    expect(screen.getByText('Choose a category')).toBeInTheDocument();
  });

  it('puts a duplicate code error on the code field', async () => {
    server.use(
      http.post('*/api/events', () =>
        HttpResponse.json(
          {
            error: {
              code: 'DUPLICATE_EVENT_CODE',
              message: 'An event with code COLDPLAY-MUM already exists',
              details: { eventCode: 'COLDPLAY-MUM' },
            },
          },
          { status: 409 },
        ),
      ),
    );
    renderApp('/admin/events/new', { as: 'ADMIN' });

    await fillNewEvent();
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(
      await screen.findByText('An event with code COLDPLAY-MUM already exists'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^Event code/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText("Couldn't save the event")).toBeInTheDocument();
  });

  it('shows "Creating…" while saving', async () => {
    server.use(
      http.post('*/api/events', async () => {
        await delay('infinite');
        return HttpResponse.json(coldplay);
      }),
    );
    renderApp('/admin/events/new', { as: 'ADMIN' });

    await fillNewEvent();
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('button', { name: 'Creating…' })).toBeDisabled();
  });
});

describe('edit event page', () => {
  it('opens from the table pre-filled, without a seats field, and saves the changes', async () => {
    server.use(...eventsHandlers(page([coldplay])).handlers);
    let body: Record<string, unknown> | undefined;
    server.use(
      http.put(`*/api/events/${coldplay.id}`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ ...coldplay, ...body });
      }),
    );
    const { router } = renderApp('/admin/events', { as: 'ADMIN' });

    const row = within(await screen.findByRole('row', { name: /Coldplay/ }));
    await userEvent.click(row.getByRole('link', { name: /^Edit/ }));

    expect(await screen.findByRole('heading', { name: 'Edit event' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Event code/)).toHaveValue('COLDPLAY-MUM');
    expect(screen.getByLabelText(/^Starts at/)).toHaveValue('2030-01-24T19:30');
    expect(screen.queryByLabelText(/^Total seats/)).not.toBeInTheDocument();
    expect(
      screen.getByText('Seat count is changed with Add seats on the events list.'),
    ).toBeInTheDocument();

    const price = screen.getByLabelText(/^Ticket price/);
    await userEvent.clear(price);
    await userEvent.type(price, '5499');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Changes saved')).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/events'));
    expect(body).toMatchObject({ code: 'COLDPLAY-MUM', price: '5499' });
    expect(body).not.toHaveProperty('seats');
  });

  it('explains when the event to edit is unknown', async () => {
    renderApp('/admin/events/00000000-0000-4000-8000-999999999999/edit', { as: 'ADMIN' });

    expect(
      await screen.findByRole('heading', { name: "We couldn't find that event" }),
    ).toBeInTheDocument();
  });
});
