import type { EventDto, Paginated } from '@event-booking/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleAlert, Info, SearchX } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { eventsApi } from '@/api/events';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { TextField } from '@/components/ui/TextField';
import {
  EMPTY_EVENT_FORM,
  eventFormSchema,
  type EventFormValues,
  fromEvent,
  toCreateRequest,
  toUpdateRequest,
} from '@/features/admin/eventForm';
import { eventsKeys } from '@/features/events/useEvents';
import type { ApiError } from '@/lib/api';
import { CATEGORIES, CATEGORY_ORDER } from '@/lib/categories';
import { cn } from '@/lib/cn';

/** API error codes that belong to one field of the form. */
const FIELD_BY_CODE: Partial<Record<string, keyof EventFormValues>> = {
  DUPLICATE_EVENT_CODE: 'code',
  INVALID_EVENT_CODE: 'code',
  EVENT_IN_PAST: 'startsAt',
  INVALID_MONEY: 'price',
  INVALID_SEAT_COUNT: 'seats',
};

/** There is no GET /events/:id; the table passes the event along, or it is found in the cache. */
function useEventToEdit(id: string | undefined): EventDto | undefined {
  const queryClient = useQueryClient();
  const fromState = (useLocation().state as { event?: EventDto } | null)?.event;
  if (!id) return undefined;
  if (fromState?.id === id) return fromState;
  for (const [, page] of queryClient.getQueriesData<Paginated<EventDto>>({
    queryKey: eventsKeys.all,
  })) {
    const match = page?.data.find((event) => event.id === id);
    if (match) return match;
  }
  return undefined;
}

function EventForm({ event }: { event?: EventDto }) {
  const mode = event ? 'edit' : 'create';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [now] = useState(() => new Date());
  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema(mode, now)),
    defaultValues: event ? fromEvent(event) : EMPTY_EVENT_FORM,
  });
  const category = useWatch({ control: form.control, name: 'category' });
  const { errors } = form.formState;

  const save = useMutation({
    mutationFn: (values: EventFormValues) =>
      event
        ? eventsApi.update(event.id, toUpdateRequest(values))
        : eventsApi.create(toCreateRequest(values)),
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({ queryKey: eventsKeys.all });
      toast.success(event ? 'Changes saved' : `Created ${saved.name}`);
      navigate('/admin/events');
    },
    onError: (error: ApiError) => {
      const field = FIELD_BY_CODE[error.code];
      if (field) form.setError(field, { message: error.message });
      const issues = (error.details.issues ?? []) as Array<{ path: string; message: string }>;
      for (const issue of issues) {
        if (issue.path in EMPTY_EVENT_FORM) {
          form.setError(issue.path as keyof EventFormValues, { message: issue.message });
        }
      }
      toast.error("Couldn't save the event");
    },
  });
  const showAlert =
    save.error && !FIELD_BY_CODE[save.error.code] && save.error.code !== 'VALIDATION_FAILED';

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
      className="flex w-full max-w-3xl flex-col gap-6 rounded-xl border border-border bg-surface p-6 shadow-sm"
    >
      {showAlert && <Alert title={save.error.message} />}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <TextField
          label="Event code"
          required
          placeholder="COLDPLAY-MUM"
          className="[&_input]:font-mono [&_input]:uppercase"
          hint="3–20 characters: capital letters, numbers and hyphens. Must be unique."
          error={errors.code?.message}
          {...form.register('code')}
        />
        <TextField
          label="Name"
          required
          placeholder="Coldplay: Music of the Spheres"
          error={errors.name?.message}
          {...form.register('name')}
        />
        <TextField
          label="Venue"
          required
          placeholder="DY Patil Stadium, Mumbai"
          className="md:col-span-2"
          error={errors.venue?.message}
          {...form.register('venue')}
        />

        <fieldset
          className="flex flex-col gap-2 md:col-span-2"
          aria-describedby={errors.category ? 'category-error' : undefined}
        >
          <legend className="mb-1 text-label-md">
            Category{' '}
            <span className="text-danger" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CATEGORY_ORDER.map((value) => {
              const { label, Icon, text } = CATEGORIES[value];
              const selected = category === value;
              return (
                <label
                  key={value}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-lg p-3 text-label-lg has-focus-visible:outline-2 has-focus-visible:outline-focus-ring',
                    selected
                      ? 'border-2 border-primary bg-primary-tint/50'
                      : 'border border-border bg-surface hover:bg-background',
                  )}
                >
                  <input
                    type="radio"
                    value={value}
                    className="sr-only"
                    {...form.register('category')}
                  />
                  <Icon className={cn('h-4 w-4', text)} aria-hidden="true" />
                  {label}
                </label>
              );
            })}
          </div>
          {errors.category && (
            <p id="category-error" className="flex items-center gap-1 text-body-sm text-danger">
              <CircleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errors.category.message}
            </p>
          )}
        </fieldset>

        <TextField
          label="Starts at"
          type="datetime-local"
          required
          hint="Shown to users in their local time. Must be in the future."
          error={errors.startsAt?.message}
          {...form.register('startsAt')}
        />
        <TextField
          label="Ticket price"
          required
          prefix="₹"
          inputMode="decimal"
          placeholder="4999.00"
          hint="Up to 2 decimals. Enter 0 for a free event."
          error={errors.price?.message}
          {...form.register('price')}
        />
        {mode === 'create' ? (
          <TextField
            label="Total seats"
            required
            inputMode="numeric"
            placeholder="400"
            hint="Between 0 and 1,000,000."
            error={errors.seats?.message}
            {...form.register('seats')}
          />
        ) : (
          <p className="flex items-start gap-2 rounded-lg border border-info/30 bg-info-tint p-3 text-body-md md:col-span-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" aria-hidden="true" />
            Seat count is changed with Add seats on the events list.
          </p>
        )}
      </div>

      <footer className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <Link
          to="/admin/events"
          className="inline-flex items-center justify-center rounded-lg border border-border bg-surface px-4 py-2 text-label-lg hover:bg-background"
        >
          Cancel
        </Link>
        <Button
          type="submit"
          loading={save.isPending}
          loadingText={event ? 'Saving…' : 'Creating…'}
        >
          {event ? 'Save changes' : 'Create event'}
        </Button>
      </footer>
    </form>
  );
}

export function EventFormPage() {
  const { id } = useParams();
  const event = useEventToEdit(id);
  const editing = Boolean(id);

  return (
    <>
      <div className="flex flex-col gap-1">
        <nav aria-label="Breadcrumb" className="text-body-sm text-on-surface-secondary">
          <Link to="/admin/events" className="hover:text-on-surface">
            Admin / Events
          </Link>{' '}
          / {editing ? 'Edit event' : 'New event'}
        </nav>
        <h1 className="text-headline-lg">{editing ? 'Edit event' : 'Create event'}</h1>
      </div>
      {editing && !event ? (
        <EmptyState
          Icon={SearchX}
          title="We couldn't find that event"
          action={
            <Link
              to="/admin/events"
              className="inline-flex rounded-lg bg-primary px-4 py-2 text-label-lg text-on-primary hover:bg-primary-hover"
            >
              Back to events
            </Link>
          }
        >
          Open it from the events list to edit it.
        </EmptyState>
      ) : (
        <EventForm key={event?.id ?? 'new'} event={event} />
      )}
    </>
  );
}
