import { describe, expect, it } from 'vitest';
import {
  activeFilterPills,
  EMPTY_FILTERS,
  hasActiveFilters,
  parseFilters,
  toApiQuery,
  toSearchParams,
  validateFilters,
} from './filters';

describe('parseFilters', () => {
  it('reads every filter and the page from the URL', () => {
    const params = new URLSearchParams(
      'q=jazz&venue=Mumbai&category=CONCERT&from=2030-01-01&to=2030-01-31&minPrice=100&maxPrice=5000&page=2',
    );

    expect(parseFilters(params)).toEqual({
      q: 'jazz',
      venue: 'Mumbai',
      category: 'CONCERT',
      from: '2030-01-01',
      to: '2030-01-31',
      minPrice: '100',
      maxPrice: '5000',
      page: 2,
    });
  });

  it('ignores an unknown category and a bad page number', () => {
    expect(parseFilters(new URLSearchParams('category=OPERA&page=-3'))).toEqual(EMPTY_FILTERS);
  });
});

describe('toSearchParams', () => {
  it('writes only the filters that are set, and page only after the first', () => {
    const params = toSearchParams({ ...EMPTY_FILTERS, venue: 'Delhi', page: 1 });

    expect(params.toString()).toBe('venue=Delhi');
  });

  it('round-trips with parseFilters', () => {
    const filters = { ...EMPTY_FILTERS, q: 'ipl', category: 'SPORTS' as const, page: 3 };

    expect(parseFilters(toSearchParams(filters))).toEqual(filters);
  });
});

describe('toApiQuery', () => {
  it('turns dates into the start and end of the chosen days in the viewer zone', () => {
    const query = toApiQuery({ ...EMPTY_FILTERS, from: '2030-01-01', to: '2030-01-31' }, 12);

    // The tests run in Asia/Kolkata (UTC+5:30).
    expect(query).toEqual({
      page: 1,
      limit: 12,
      from: '2029-12-31T18:30:00.000Z',
      to: '2030-01-31T18:29:59.999Z',
    });
  });

  it('passes text, category and prices through and drops empty values', () => {
    expect(
      toApiQuery(
        { ...EMPTY_FILTERS, q: 'jazz', category: 'CONCERT', maxPrice: '5000', page: 2 },
        12,
      ),
    ).toEqual({ page: 2, limit: 12, q: 'jazz', category: 'CONCERT', maxPrice: '5000' });
  });
});

describe('hasActiveFilters', () => {
  it('is false when only the page is set', () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, page: 4 })).toBe(false);
  });

  it('is true when any filter is set', () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, venue: 'Kochi' })).toBe(true);
  });
});

describe('validateFilters', () => {
  it('rejects a minimum price above the maximum', () => {
    expect(validateFilters({ ...EMPTY_FILTERS, minPrice: '5000', maxPrice: '100' })).toEqual({
      maxPrice: "Max price can't be less than min price",
    });
  });

  it('rejects an end date before the start date', () => {
    expect(validateFilters({ ...EMPTY_FILTERS, from: '2030-02-01', to: '2030-01-01' })).toEqual({
      to: "End date can't be before start date",
    });
  });

  it('rejects prices that are not amounts', () => {
    expect(validateFilters({ ...EMPTY_FILTERS, minPrice: '-5' })).toEqual({
      minPrice: 'Enter an amount like 500 or 499.50',
    });
  });

  it('accepts valid filters', () => {
    expect(validateFilters({ ...EMPTY_FILTERS, minPrice: '100', maxPrice: '100' })).toEqual({});
  });
});

describe('activeFilterPills', () => {
  it('describes each active filter in words', () => {
    const pills = activeFilterPills({
      ...EMPTY_FILTERS,
      q: 'jazz',
      category: 'CONCERT',
      venue: 'Mumbai',
      maxPrice: '5000',
      from: '2030-01-05',
    });

    expect(pills.map((p) => p.label)).toEqual([
      '“jazz”',
      'Concert',
      'Mumbai',
      'From 5 Jan 2030',
      'Up to ₹5,000',
    ]);
  });

  it('removes just its own filter and returns to the first page', () => {
    const filters = { ...EMPTY_FILTERS, category: 'CONCERT' as const, venue: 'Mumbai', page: 3 };
    const venuePill = activeFilterPills(filters).find((p) => p.label === 'Mumbai');

    expect(venuePill?.remove(filters)).toEqual({ ...EMPTY_FILTERS, category: 'CONCERT', page: 1 });
  });
});
