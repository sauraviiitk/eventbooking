import {
  categorySchema,
  type CreateEventRequest,
  type EventDto,
  type UpdateEventRequest,
} from '@event-booking/contracts';
import { z } from 'zod';

/** Form state: every field is a string, as the inputs hold it. */
export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: EventDto['category'] | '';
  /** datetime-local value in the viewer's zone, e.g. "2030-01-24T19:30". */
  startsAt: string;
  price: string;
  seats: string;
}

export const EMPTY_EVENT_FORM: EventFormValues = {
  code: '',
  name: '',
  venue: '',
  category: '',
  startsAt: '',
  price: '',
  seats: '',
};

/** The API's rules, with messages written for the form. */
export function eventFormSchema(mode: 'create' | 'edit', now: Date) {
  return z.object({
    code: z
      .string()
      .trim()
      .min(3, 'Code must be at least 3 characters')
      .max(20, 'Code must be at most 20 characters')
      .regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/, 'Use capital letters, numbers and hyphens'),
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    venue: z.string().trim().min(2, 'Venue must be at least 2 characters').max(120),
    category: z.union([categorySchema, z.literal('')]).refine((v) => v !== '', 'Choose a category'),
    startsAt: z
      .string()
      .min(1, 'Choose a start date and time')
      .refine((v) => v === '' || new Date(v) > now, 'An event must start in the future'),
    price: z
      .string()
      .trim()
      .regex(
        /^\d{1,9}(\.\d{1,2})?$/,
        'Price must be a non-negative amount with at most 2 decimals',
      ),
    seats:
      mode === 'create'
        ? z
            .string()
            .trim()
            .regex(/^\d+$/, 'Seats must be a whole number')
            .refine((v) => Number(v) <= 1_000_000, 'At most 1,000,000 seats')
        : z.string(),
  });
}

const details = (values: EventFormValues) => ({
  code: values.code.trim().toUpperCase(),
  name: values.name.trim(),
  venue: values.venue.trim(),
  category: values.category as EventDto['category'],
  startsAt: new Date(values.startsAt).toISOString(),
  price: values.price.trim(),
});

export const toCreateRequest = (values: EventFormValues): CreateEventRequest => ({
  ...details(values),
  seats: Number(values.seats),
});

export const toUpdateRequest = (values: EventFormValues): UpdateEventRequest => details(values);

const pad = (n: number) => String(n).padStart(2, '0');

export function fromEvent(event: EventDto): EventFormValues {
  const d = new Date(event.startsAt);
  const local = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: local,
    price: event.price,
    seats: '',
  };
}
