import { delay, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { server } from './msw/server';
import { eventsHandlers, page } from './msw/events';
import { anEvent } from './support/builders';
import { renderApp } from './support/renderApp';

const coldplay = anEvent();
const jazz = anEvent({
  code: 'JAZZ-BLR',
  name: 'Bengaluru Jazz Night',
  venue: 'The Humming Tree, Bengaluru',
  pricePaise: 99_900,
  seatsAvailable: 5,
});
const marathon = anEvent({
  code: 'MARATHON-MUM',
  name: 'Mumbai Half Marathon (spectator pass)',
  category: 'SPORTS',
  seatsAvailable: 0,
});
const devfest = anEvent({
  code: 'DEVFEST-HYD',
  name: 'DevFest Hyderabad',
  category: 'CONFERENCE',
  pricePaise: 0,
});

function serve(...args: Parameters<typeof eventsHandlers>) {
  const { handlers, requests } = eventsHandlers(...args);
  server.use(...handlers);
  return requests;
}

const card = (name: string) => screen.getByRole('article', { name });

describe('events page', () => {
  it('lists upcoming events with price, date and seats left', async () => {
    serve(page([coldplay, jazz, marathon, devfest], { total: 30 }));
    renderApp('/');

    const coldplayCard = await screen.findByRole('article', {
      name: 'Coldplay: Music of the Spheres',
    });
    expect(within(coldplayCard).getByText('₹4,999.00')).toBeInTheDocument();
    expect(within(coldplayCard).getByText('Thu, 24 Jan 2030 · 7:30 PM')).toBeInTheDocument();
    expect(within(coldplayCard).getByText('400 seats left')).toBeInTheDocument();
    expect(within(coldplayCard).getByRole('button', { name: 'Book tickets' })).toBeEnabled();
    expect(within(card('Bengaluru Jazz Night')).getByText('Only 5 left')).toBeInTheDocument();
    expect(within(card('DevFest Hyderabad')).getByText('Free')).toBeInTheDocument();
    expect(screen.getByText('Showing 1–4 of 30 events')).toBeInTheDocument();
  });

  it('disables booking for a sold-out event and says why', async () => {
    serve(page([marathon]));
    renderApp('/');

    const marathonCard = await screen.findByRole('article', { name: /Half Marathon/ });
    expect(within(marathonCard).getByRole('button', { name: 'Sold out' })).toBeDisabled();
  });

  it('shows skeleton cards while loading', async () => {
    serve(async () => {
      await delay('infinite');
      return HttpResponse.json(page([]));
    });
    renderApp('/');

    expect(await screen.findByRole('status', { name: 'Loading events' })).toBeInTheDocument();
  });

  it('offers a retry when events fail to load', async () => {
    let calls = 0;
    serve(() => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Boom', details: {} } },
            { status: 500 },
          )
        : HttpResponse.json(page([coldplay]));
    });
    renderApp('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('article', { name: coldplay.name })).toBeInTheDocument();
  });

  it('searches by text and keeps the search in the URL', async () => {
    const requests = serve(page([jazz]));
    const { router } = renderApp('/');

    await userEvent.type(await screen.findByRole('searchbox'), 'jazz{Enter}');

    await waitFor(() => expect(router.state.location.search).toBe('?q=jazz'));
    const last = requests.at(-1);
    expect(last?.pathname).toBe('/api/events/search');
    expect(last?.searchParams.get('q')).toBe('jazz');
  });

  it('filters by category, shows the active filter and removes it again', async () => {
    const requests = serve(page([coldplay]));
    const { router } = renderApp('/');
    const filters = within(await screen.findByRole('form', { name: 'Filters' }));

    await userEvent.click(filters.getByRole('button', { name: 'Concert' }));
    await userEvent.click(filters.getByRole('button', { name: 'Apply filters' }));

    await waitFor(() => expect(requests.at(-1)?.searchParams.get('category')).toBe('CONCERT'));
    const active = screen.getByRole('list', { name: 'Active filters' });
    await userEvent.click(within(active).getByRole('button', { name: 'Remove Concert filter' }));

    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(requests.at(-1)?.pathname).toBe('/api/events');
  });

  it('loads filters from a shared link', async () => {
    const requests = serve(page([marathon]));
    renderApp('/?category=SPORTS&venue=Mumbai');

    await screen.findByRole('article', { name: /Half Marathon/ });
    expect(requests[0]?.searchParams.get('category')).toBe('SPORTS');
    expect(requests[0]?.searchParams.get('venue')).toBe('Mumbai');
    expect(screen.getByRole('button', { name: 'Remove Mumbai filter' })).toBeInTheDocument();
  });

  it('explains an impossible price range without calling the API', async () => {
    const requests = serve(page([coldplay]));
    renderApp('/');
    const filters = within(await screen.findByRole('form', { name: 'Filters' }));
    await screen.findByRole('article', { name: coldplay.name });

    await userEvent.type(filters.getByLabelText('Min'), '5000');
    await userEvent.type(filters.getByLabelText('Max'), '100');
    await userEvent.click(filters.getByRole('button', { name: 'Apply filters' }));

    expect(await filters.findByText("Max price can't be less than min price")).toBeInTheDocument();
    expect(requests).toHaveLength(1);
  });

  it('shows an empty state that resets the filters', async () => {
    serve(page([]));
    const { router } = renderApp('/?venue=Atlantis');

    expect(
      await screen.findByRole('heading', { name: 'No events match these filters' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reset filters' }));

    await waitFor(() => expect(router.state.location.search).toBe(''));
  });

  it('moves between pages', async () => {
    const requests = serve(page([coldplay], { total: 30 }));
    const { router } = renderApp('/');

    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));

    await waitFor(() => expect(router.state.location.search).toBe('?page=2'));
    expect(requests.at(-1)?.searchParams.get('page')).toBe('2');
  });
});
