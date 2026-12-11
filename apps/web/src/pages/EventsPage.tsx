import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import type { EventDto } from '@event-booking/contracts';
import { ArrowUpDown, CircleAlert, Search, SearchX, SlidersHorizontal, X } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { BookDialog } from '@/features/bookings/BookDialog';
import { Pagination } from '@/components/ui/Pagination';
import { EventCard, EventCardSkeleton } from '@/features/events/EventCard';
import { FilterPanel } from '@/features/events/FilterPanel';
import {
  activeFilterPills,
  EMPTY_FILTERS,
  type EventFilters,
  parseFilters,
  toSearchParams,
} from '@/features/events/filters';
import { useEvents } from '@/features/events/useEvents';

function SearchBar({ value, onSearch }: { value: string; onSearch: (q: string) => void }) {
  const [q, setQ] = useState(value);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(q.trim());
  };
  return (
    <form role="search" onSubmit={submit} className="flex flex-1 items-center gap-3">
      <div className="relative flex flex-1 items-center">
        <Search
          className="pointer-events-none absolute left-3 h-5 w-5 text-on-surface-muted"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Search events by name or venue"
          placeholder="Search events by name or venue"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full rounded-lg border border-border bg-surface py-3 pr-3 pl-11 text-body-lg placeholder:text-on-surface-muted focus:border-primary focus:ring-2 focus:ring-focus-ring focus:ring-offset-2 focus:outline-none"
        />
      </div>
      <Button type="submit" size="lg" className="hidden sm:inline-flex">
        Search
      </Button>
    </form>
  );
}

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseFilters(searchParams);
  const filtersKey = toSearchParams(filters).toString();
  const events = useEvents(filters);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selected, setSelected] = useState<EventDto | null>(null);
  const now = new Date();

  const apply = (next: EventFilters) => setSearchParams(toSearchParams(next));
  const pills = activeFilterPills(filters);
  const page = events.data;
  const totalPages = page ? Math.max(1, Math.ceil(page.total / page.limit)) : 1;
  const first = page && page.total > 0 ? (page.page - 1) * page.limit + 1 : 0;
  const last = page ? first + page.data.length - 1 : 0;

  let content;
  if (events.isPending) {
    content = (
      <div
        role="status"
        aria-label="Loading events"
        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <EventCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (events.isError) {
    content = (
      <EmptyState
        tone="danger"
        Icon={CircleAlert}
        title="We couldn't load events"
        action={
          <Button variant="secondary" onClick={() => events.refetch()}>
            Try again
          </Button>
        }
      >
        {events.error.status === 0 ? 'Check your connection and try again.' : events.error.message}
      </EmptyState>
    );
  } else if (events.data.data.length === 0) {
    content = (
      <EmptyState
        Icon={SearchX}
        title={pills.length ? 'No events match these filters' : 'No upcoming events yet'}
        action={
          pills.length ? (
            <Button variant="secondary" onClick={() => apply(EMPTY_FILTERS)}>
              Reset filters
            </Button>
          ) : undefined
        }
      >
        {pills.length
          ? 'Try removing a filter or widening the date range.'
          : 'New events will show up here as soon as they are announced.'}
      </EmptyState>
    );
  } else {
    content = (
      <>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Events">
          {events.data.data.map((event) => (
            <li key={event.id}>
              <EventCard event={event} now={now} onBook={setSelected} />
            </li>
          ))}
        </ul>
        <Pagination
          page={events.data.page}
          totalPages={totalPages}
          onChange={(n) => apply({ ...filters, page: n })}
        />
      </>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg">Upcoming events</h1>
          <p className="text-body-md text-on-surface-secondary" aria-live="polite">
            {page ? `Showing ${first}–${last} of ${page.total} events` : 'Loading events…'}
          </p>
        </div>
        <p className="flex items-center gap-2 text-label-lg">
          <ArrowUpDown className="h-4 w-4 text-on-surface-secondary" aria-hidden="true" />
          Soonest first
        </p>
      </div>

      <div className="flex items-center gap-3">
        <SearchBar
          key={filters.q}
          value={filters.q}
          onSearch={(q) => apply({ ...filters, q, page: 1 })}
        />
        <Button
          variant="secondary"
          size="icon"
          className="relative h-12 w-12 lg:hidden"
          aria-label={pills.length ? `Filters (${pills.length} active)` : 'Filters'}
          onClick={() => setDrawerOpen(true)}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          {pills.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-label-md text-on-primary">
              {pills.length}
            </span>
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <aside className="sticky top-24 hidden rounded-xl border border-border bg-surface p-6 shadow-sm lg:col-span-3 lg:block">
          <FilterPanel key={filtersKey} value={filters} onApply={apply} />
        </aside>

        <section className="flex flex-col gap-4 lg:col-span-9" aria-label="Results">
          {pills.length > 0 && (
            <ul
              className="flex gap-2 overflow-x-auto pb-1 lg:flex-wrap"
              aria-label="Active filters"
            >
              {pills.map((pill) => (
                <li
                  key={pill.key}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/20 bg-primary-tint py-1 pr-1 pl-3 text-label-md text-primary"
                >
                  {pill.label}
                  <button
                    type="button"
                    aria-label={`Remove ${pill.label} filter`}
                    onClick={() => apply(pill.remove(filters))}
                    className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-primary/10"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {content}
        </section>
      </div>

      {selected && (
        <BookDialog key={selected.id} event={selected} onClose={() => setSelected(null)} />
      )}

      <Dialog open={drawerOpen} onClose={setDrawerOpen} className="relative z-50 lg:hidden">
        <DialogBackdrop className="fixed inset-0 bg-on-surface/50" />
        <DialogPanel className="fixed inset-x-0 bottom-0 flex max-h-[90vh] flex-col overflow-y-auto rounded-t-xl bg-surface p-6 shadow-xl">
          <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-border" aria-hidden="true" />
          <div className="mb-2 flex justify-end">
            <DialogTitle className="sr-only">Filters</DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close filters"
              onClick={() => setDrawerOpen(false)}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
          <FilterPanel
            key={filtersKey}
            value={filters}
            submitLabel="Show events"
            onApply={(next) => {
              apply(next);
              setDrawerOpen(false);
            }}
          />
        </DialogPanel>
      </Dialog>
    </>
  );
}
