import { describe, expect, it, vi } from 'vitest';
import type { EventSearchQuery } from '@/application/ports/EventRepository';
import { SearchEvents } from '@/application/events/SearchEvents';
import { InvalidSearchFilterError } from '@/domain/event/errors';
import { FIXED_NOW, FixedClock } from '@test/support/FixedClock';
import { shift } from '@test/support/time';

function setup() {
  const search = vi.fn(async (query: EventSearchQuery) => ({
    data: [],
    page: query.page,
    limit: query.limit,
    total: 0,
  }));
  return { search, searchEvents: new SearchEvents({ search }, new FixedClock()) };
}

describe('SearchEvents', () => {
  it('converts rupee prices to paise, trims text and passes the clock time', async () => {
    const { search, searchEvents } = setup();

    await searchEvents.execute({
      q: '  jazz ',
      venue: ' Mumbai',
      category: 'CONCERT',
      minPrice: '100',
      maxPrice: '499.50',
      page: 2,
      limit: 10,
    });

    expect(search).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'jazz',
        venue: 'Mumbai',
        category: 'CONCERT',
        minPricePaise: 10_000,
        maxPricePaise: 49_950,
        page: 2,
        limit: 10,
        now: FIXED_NOW,
      }),
    );
  });

  it('treats blank text filters as absent', async () => {
    const { search, searchEvents } = setup();

    await searchEvents.execute({ q: '   ', page: 1, limit: 20 });

    expect(search.mock.calls[0]?.[0].name).toBeUndefined();
  });

  it('rejects minPrice greater than maxPrice', async () => {
    const { searchEvents } = setup();

    await expect(
      searchEvents.execute({ minPrice: '500', maxPrice: '100', page: 1, limit: 20 }),
    ).rejects.toThrow(InvalidSearchFilterError);
  });

  it('rejects a from date after the to date', async () => {
    const { searchEvents } = setup();

    await expect(
      searchEvents.execute({
        from: shift(FIXED_NOW, '5d'),
        to: shift(FIXED_NOW, '1d'),
        page: 1,
        limit: 20,
      }),
    ).rejects.toThrow(InvalidSearchFilterError);
  });
});
