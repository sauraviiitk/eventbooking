import { type CategoryDto, categorySchema } from '@event-booking/contracts';
import { CATEGORIES } from '@/lib/categories';

/** The events filters as they appear in the URL and the form: plain strings, '' when unset. */
export interface EventFilters {
  q: string;
  venue: string;
  category: CategoryDto | '';
  /** YYYY-MM-DD in the viewer's zone. */
  from: string;
  to: string;
  /** Rupees as typed. */
  minPrice: string;
  maxPrice: string;
  page: number;
}

export const EMPTY_FILTERS: EventFilters = {
  q: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
  page: 1,
};

const TEXT_KEYS = ['q', 'venue', 'from', 'to', 'minPrice', 'maxPrice'] as const;

export function parseFilters(params: URLSearchParams): EventFilters {
  const filters = { ...EMPTY_FILTERS };
  for (const key of TEXT_KEYS) filters[key] = params.get(key)?.trim() ?? '';
  const category = categorySchema.safeParse(params.get('category'));
  filters.category = category.success ? category.data : '';
  const page = Number(params.get('page'));
  filters.page = Number.isInteger(page) && page > 1 ? page : 1;
  return filters;
}

export function toSearchParams(filters: EventFilters): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of ['q', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice'] as const) {
    if (filters[key]) params.set(key, filters[key]);
  }
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

export function hasActiveFilters(filters: EventFilters): boolean {
  return (['q', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice'] as const).some(
    (key) => filters[key] !== '',
  );
}

/** Local midnight at the start (or the last millisecond) of a YYYY-MM-DD day, as UTC ISO. */
function dayBoundary(day: string, end: boolean): string {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number];
  const local = end
    ? new Date(year, month - 1, date, 23, 59, 59, 999)
    : new Date(year, month - 1, date, 0, 0, 0, 0);
  return local.toISOString();
}

export type EventsApiQuery = Partial<
  Record<'q' | 'venue' | 'category' | 'from' | 'to' | 'minPrice' | 'maxPrice', string>
> & {
  page: number;
  limit: number;
};

/** The query string for GET /events/search; empty filters are left out. */
export function toApiQuery(filters: EventFilters, limit: number): EventsApiQuery {
  const query: EventsApiQuery = { page: filters.page, limit };
  if (filters.q) query.q = filters.q;
  if (filters.venue) query.venue = filters.venue;
  if (filters.category) query.category = filters.category;
  if (filters.from) query.from = dayBoundary(filters.from, false);
  if (filters.to) query.to = dayBoundary(filters.to, true);
  if (filters.minPrice) query.minPrice = filters.minPrice;
  if (filters.maxPrice) query.maxPrice = filters.maxPrice;
  return query;
}

const AMOUNT = /^\d{1,9}(\.\d{1,2})?$/;

export type FilterErrors = Partial<Record<keyof EventFilters, string>>;

/** The same checks the API makes, so mistakes are explained before a request is sent. */
export function validateFilters(filters: EventFilters): FilterErrors {
  const errors: FilterErrors = {};
  for (const key of ['minPrice', 'maxPrice'] as const) {
    if (filters[key] && !AMOUNT.test(filters[key]))
      errors[key] = 'Enter an amount like 500 or 499.50';
  }
  if (
    !errors.minPrice &&
    !errors.maxPrice &&
    filters.minPrice &&
    filters.maxPrice &&
    Number(filters.minPrice) > Number(filters.maxPrice)
  ) {
    errors.maxPrice = "Max price can't be less than min price";
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    errors.to = "End date can't be before start date";
  }
  return errors;
}

const shortDate = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const rupees = (amount: string) =>
  `₹${Number(amount).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export interface FilterPill {
  key: string;
  label: string;
  remove: (filters: EventFilters) => EventFilters;
}

const without =
  (...keys: Array<keyof Omit<EventFilters, 'page'>>) =>
  (filters: EventFilters) => {
    const next = { ...filters, page: 1 };
    for (const key of keys) next[key] = '';
    return next;
  };

/** A removable pill per active filter, in the order the filter panel lists them. */
export function activeFilterPills(filters: EventFilters): FilterPill[] {
  const pills: FilterPill[] = [];
  if (filters.q) pills.push({ key: 'q', label: `“${filters.q}”`, remove: without('q') });
  if (filters.category) {
    pills.push({
      key: 'category',
      label: CATEGORIES[filters.category].label,
      remove: without('category'),
    });
  }
  if (filters.venue) pills.push({ key: 'venue', label: filters.venue, remove: without('venue') });
  if (filters.from || filters.to) {
    const label =
      filters.from && filters.to
        ? `${shortDate(filters.from)} – ${shortDate(filters.to)}`
        : filters.from
          ? `From ${shortDate(filters.from)}`
          : `Until ${shortDate(filters.to)}`;
    pills.push({ key: 'dates', label, remove: without('from', 'to') });
  }
  if (filters.minPrice || filters.maxPrice) {
    const label =
      filters.minPrice && filters.maxPrice
        ? `${rupees(filters.minPrice)} – ${rupees(filters.maxPrice)}`
        : filters.minPrice
          ? `From ${rupees(filters.minPrice)}`
          : `Up to ${rupees(filters.maxPrice)}`;
    pills.push({ key: 'price', label, remove: without('minPrice', 'maxPrice') });
  }
  return pills;
}
