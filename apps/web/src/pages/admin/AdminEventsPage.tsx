import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { type CategoryDto, categorySchema, type EventDto } from '@event-booking/contracts';
import { CircleAlert, CirclePlus, Ellipsis, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { CategoryPill } from '@/components/ui/CategoryPill';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { AddSeatsDialog } from '@/features/admin/AddSeatsDialog';
import { DeleteEventDialog } from '@/features/admin/DeleteEventDialog';
import { parseFilters, toSearchParams } from '@/features/events/filters';
import { useEvents } from '@/features/events/useEvents';
import { CATEGORIES, CATEGORY_ORDER } from '@/lib/categories';
import { cn } from '@/lib/cn';
import { FEW_SEATS_LEFT } from '@/lib/events';
import { formatEventDate, formatPrice } from '@/lib/format';

type Dialog = { kind: 'add-seats' | 'delete'; event: EventDto } | null;

function SeatsCell({ seats }: { seats: number }) {
  if (seats === 0) {
    return (
      <span className="rounded-full bg-border px-2 py-1 text-label-md text-on-surface-secondary">
        Sold out
      </span>
    );
  }
  return (
    <span className={cn('tabular-nums', seats <= FEW_SEATS_LEFT && 'text-label-lg text-warning')}>
      {seats}
    </span>
  );
}

const iconButton =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-secondary hover:bg-background hover:text-on-surface';

export function AdminEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseFilters(searchParams);
  const events = useEvents(filters);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [q, setQ] = useState(filters.q);

  const search = (e: FormEvent) => {
    e.preventDefault();
    setSearchParams(toSearchParams({ ...filters, q: q.trim(), page: 1 }));
  };
  const setCategory = (value: string) => {
    const parsed = categorySchema.safeParse(value);
    setSearchParams(
      toSearchParams({ ...filters, category: parsed.success ? parsed.data : '', page: 1 }),
    );
  };
  const editLink = (event: EventDto) => ({
    to: `/admin/events/${event.id}/edit`,
    state: { event },
  });

  let content;
  if (events.isPending) {
    content = (
      <div role="status" aria-label="Loading events" className="flex flex-col gap-3 p-6">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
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
        {events.error.message}
      </EmptyState>
    );
  } else if (events.data.data.length === 0) {
    content = (
      <EmptyState Icon={Search} title="No upcoming events found">
        {filters.q || filters.category
          ? 'Try another name or category.'
          : 'Create the first event to get started.'}
      </EmptyState>
    );
  } else {
    const rows = events.data.data;
    content = (
      <>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 border-b border-border bg-background">
              <tr className="text-label-md text-on-surface-secondary uppercase">
                <th scope="col" className="px-4 py-3">
                  Code
                </th>
                <th scope="col" className="px-4 py-3">
                  Event
                </th>
                <th scope="col" className="px-4 py-3">
                  Category
                </th>
                <th scope="col" className="px-4 py-3">
                  Starts
                </th>
                <th scope="col" className="px-4 py-3">
                  Price
                </th>
                <th scope="col" className="px-4 py-3">
                  Seats left
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((event) => (
                <tr
                  key={event.id}
                  className="border-b border-border text-body-md last:border-0 hover:bg-background"
                >
                  <td className="px-4 py-3 font-mono text-body-sm">{event.code}</td>
                  <th scope="row" className="px-4 py-3 text-left font-normal">
                    <span className="block text-label-lg">{event.name}</span>
                    <span className="block text-body-sm text-on-surface-secondary">
                      {event.venue}
                    </span>
                  </th>
                  <td className="px-4 py-3">
                    <CategoryPill category={event.category} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatEventDate(event.startsAt)}</td>
                  <td className="px-4 py-3 tabular-nums">{formatPrice(event.pricePaise)}</td>
                  <td className="px-4 py-3">
                    <SeatsCell seats={event.seatsAvailable} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link
                        {...editLink(event)}
                        className={iconButton}
                        aria-label={`Edit ${event.name}`}
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        className={iconButton}
                        aria-label={`Add seats to ${event.name}`}
                        title="Add seats"
                        onClick={() => setDialog({ kind: 'add-seats', event })}
                      >
                        <CirclePlus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={cn(iconButton, 'hover:bg-danger-tint hover:text-danger')}
                        aria-label={`Delete ${event.name}`}
                        title="Delete"
                        onClick={() => setDialog({ kind: 'delete', event })}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="flex flex-col divide-y divide-border md:hidden" aria-label="Events">
          {rows.map((event) => (
            <li key={event.id} className="flex items-start justify-between gap-3 p-4">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-body-sm text-on-surface-secondary">
                  {event.code}
                </span>
                <span className="text-label-lg">{event.name}</span>
                <span className="text-body-sm text-on-surface-secondary">
                  {formatEventDate(event.startsAt)}
                </span>
                <span className="flex items-center gap-2 text-body-sm">
                  {formatPrice(event.pricePaise)} · <SeatsCell seats={event.seatsAvailable} />
                </span>
              </div>
              <Menu>
                <MenuButton className={iconButton} aria-label={`Actions for ${event.name}`}>
                  <Ellipsis className="h-4 w-4" aria-hidden="true" />
                </MenuButton>
                <MenuItems
                  anchor="bottom end"
                  className="z-40 w-40 rounded-lg border border-border bg-surface p-1 shadow-lg focus:outline-none"
                >
                  <MenuItem>
                    <Link
                      {...editLink(event)}
                      className="block rounded-md px-3 py-2 text-body-md data-focus:bg-background"
                    >
                      Edit
                    </Link>
                  </MenuItem>
                  <MenuItem>
                    <button
                      type="button"
                      onClick={() => setDialog({ kind: 'add-seats', event })}
                      className="block w-full rounded-md px-3 py-2 text-left text-body-md data-focus:bg-background"
                    >
                      Add seats
                    </button>
                  </MenuItem>
                  <MenuItem>
                    <button
                      type="button"
                      onClick={() => setDialog({ kind: 'delete', event })}
                      className="block w-full rounded-md px-3 py-2 text-left text-body-md text-danger data-focus:bg-danger-tint"
                    >
                      Delete
                    </button>
                  </MenuItem>
                </MenuItems>
              </Menu>
            </li>
          ))}
        </ul>
      </>
    );
  }

  const page = events.data;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <nav aria-label="Breadcrumb" className="text-body-sm text-on-surface-secondary">
            Admin / Events
          </nav>
          <h1 className="text-headline-lg">Manage events</h1>
          <p className="text-body-md text-on-surface-secondary">Upcoming events only</p>
        </div>
        <Link
          to="/admin/events/new"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-label-lg text-on-primary hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New event
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form
          role="search"
          onSubmit={search}
          className="relative flex min-w-64 flex-1 items-center"
        >
          <Search
            className="pointer-events-none absolute left-3 h-4 w-4 text-on-surface-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search events by name"
            placeholder="Search by name"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 text-body-md placeholder:text-on-surface-muted focus:border-primary focus:ring-2 focus:ring-focus-ring focus:ring-offset-2 focus:outline-none"
          />
        </form>
        <select
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-body-md focus:border-primary focus:ring-2 focus:ring-focus-ring focus:ring-offset-2 focus:outline-none"
        >
          <option value="">All categories</option>
          {CATEGORY_ORDER.map((c: CategoryDto) => (
            <option key={c} value={c}>
              {CATEGORIES[c].label}
            </option>
          ))}
        </select>
      </div>

      <section
        aria-label="Events"
        className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm"
      >
        {content}
      </section>

      {page && page.total > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-body-md text-on-surface-secondary">
            Showing {(page.page - 1) * page.limit + 1}–
            {(page.page - 1) * page.limit + page.data.length} of {page.total}
          </p>
          <Pagination
            page={page.page}
            totalPages={Math.ceil(page.total / page.limit)}
            onChange={(n) => setSearchParams(toSearchParams({ ...filters, page: n }))}
          />
        </div>
      )}

      {dialog?.kind === 'add-seats' && (
        <AddSeatsDialog
          key={dialog.event.id}
          event={dialog.event}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <DeleteEventDialog
          key={dialog.event.id}
          event={dialog.event}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
