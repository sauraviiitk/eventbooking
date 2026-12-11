import { z } from 'zod';

export const categorySchema = z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']);
export type CategoryDto = z.infer<typeof categorySchema>;

/** Rupees as a string or number with at most two decimals; the API converts it to integer paise. */
export const priceSchema = z
  .union([z.string(), z.number()])
  .transform((value) => String(value).trim())
  .pipe(
    z
      .string()
      .regex(
        /^\d{1,9}(\.\d{1,2})?$/,
        'Price must be a non-negative amount with at most 2 decimals',
      ),
  );

const isoDateTime = z
  .string()
  .datetime({ offset: true, message: 'Use an ISO 8601 date-time, e.g. 2030-05-01T18:30:00Z' });

export const createEventRequestSchema = z.object({
  code: z.string().trim().min(3, 'Code must be at least 3 characters').max(20),
  name: z.string().trim().min(2).max(120),
  venue: z.string().trim().min(2).max(120),
  category: categorySchema,
  startsAt: isoDateTime,
  price: priceSchema,
  seats: z.number().int('Seats must be a whole number').min(0).max(1_000_000),
});
export type CreateEventRequest = z.input<typeof createEventRequestSchema>;

/** Details only: seat counts change through add-seats, so `seats` is not accepted here. */
export const updateEventRequestSchema = createEventRequestSchema
  .omit({ seats: true })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, {
    message: 'Provide at least one field to update',
  });
export type UpdateEventRequest = z.input<typeof updateEventRequestSchema>;

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type PaginationQuery = z.input<typeof paginationQuerySchema>;

const optionalText = z
  .string()
  .trim()
  .max(100)
  .optional()
  .transform((value) => value || undefined);

/** All filters are optional and combine with AND; only upcoming events are returned. */
export const searchEventsQuerySchema = paginationQuerySchema
  .extend({
    q: optionalText,
    venue: optionalText,
    category: categorySchema.optional(),
    from: isoDateTime.optional(),
    to: isoDateTime.optional(),
    minPrice: priceSchema.optional(),
    maxPrice: priceSchema.optional(),
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || Number(minPrice) <= Number(maxPrice),
    { message: 'minPrice cannot be greater than maxPrice', path: ['maxPrice'] },
  )
  .refine(({ from, to }) => !from || !to || new Date(from) <= new Date(to), {
    message: 'from cannot be after to',
    path: ['to'],
  });
export type SearchEventsQuery = z.input<typeof searchEventsQuerySchema>;

export const idParamsSchema = z.object({ id: z.string().uuid('Must be a valid id') });

export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: CategoryDto;
  /** ISO 8601, UTC. */
  startsAt: string;
  /** Rupees as a two-decimal string, e.g. "1499.00". */
  price: string;
  pricePaise: number;
  seatsAvailable: number;
}

export interface Paginated<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}
