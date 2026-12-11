import {
  extendZodWithOpenApi,
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  type RouteConfig,
} from '@asteasolutions/zod-to-openapi';
import {
  addSeatsRequestSchema,
  bookingStatusSchema,
  bookTicketsRequestSchema,
  categorySchema,
  createEventRequestSchema,
  idParamsSchema,
  loginRequestSchema,
  paginationQuerySchema,
  registerRequestSchema,
  roleSchema,
  searchEventsQuerySchema,
  updateEventRequestSchema,
} from '@event-booking/contracts';
import { z, type ZodTypeAny } from 'zod';

extendZodWithOpenApi(z);

type Responses = RouteConfig['responses'];

function buildDocument() {
  const registry = new OpenAPIRegistry();
  registry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
  });

  const ErrorResponse = registry.register(
    'ErrorResponse',
    z.object({
      error: z.object({
        code: z.string().openapi({ example: 'SEATS_UNAVAILABLE' }),
        message: z.string().openapi({ example: 'Only 2 seats left' }),
        details: z.record(z.unknown()),
      }),
    }),
  );
  const User = registry.register(
    'User',
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      email: z.string().email(),
      role: roleSchema,
    }),
  );
  const AuthResponse = registry.register(
    'AuthResponse',
    z.object({ user: User, token: z.string() }),
  );
  const rupees = z.string().openapi({ example: '1499.00', description: 'Rupees, two decimals' });
  const Event = registry.register(
    'Event',
    z.object({
      id: z.string().uuid(),
      code: z.string().openapi({ example: 'ROCK-BLR' }),
      name: z.string(),
      venue: z.string(),
      category: categorySchema,
      startsAt: z.string().datetime(),
      price: rupees,
      pricePaise: z.number().int(),
      seatsAvailable: z.number().int(),
    }),
  );
  const EventSummary = Event.pick({
    id: true,
    code: true,
    name: true,
    venue: true,
    category: true,
    startsAt: true,
  });
  const Booking = registry.register(
    'Booking',
    z.object({
      id: z.string().uuid(),
      eventId: z.string().uuid(),
      tickets: z.number().int(),
      unitPrice: rupees,
      unitPricePaise: z.number().int(),
      totalPrice: rupees,
      totalPricePaise: z.number().int(),
      status: bookingStatusSchema,
      bookedAt: z.string().datetime(),
      cancelledAt: z.string().datetime().nullable(),
      event: EventSummary.optional().openapi({ description: 'Present on GET /bookings/me' }),
    }),
  );
  const paginated = (item: ZodTypeAny) =>
    z.object({
      data: z.array(item),
      page: z.number().int(),
      limit: z.number().int(),
      total: z.number().int(),
    });

  const json = (schema: ZodTypeAny, description: string) => ({
    description,
    content: { 'application/json': { schema } },
  });
  const failure = (description: string) => json(ErrorResponse, description);
  const body = (schema: ZodTypeAny) => ({
    body: { content: { 'application/json': { schema } }, required: true },
  });

  const open = (config: RouteConfig) => registry.registerPath(config);
  const signedIn = ({ responses, ...config }: RouteConfig & { responses: Responses }) =>
    registry.registerPath({
      ...config,
      security: [{ bearerAuth: [] }],
      responses: { ...responses, 401: failure('Missing, invalid or expired token') },
    });
  const adminOnly = ({ responses, ...config }: RouteConfig) =>
    signedIn({ ...config, responses: { ...responses, 403: failure('Admins only') } });

  open({
    method: 'get',
    path: '/api/health',
    tags: ['System'],
    summary: 'Liveness and database check',
    responses: {
      200: json(z.object({ status: z.literal('ok') }), 'Healthy'),
      503: json(z.object({ status: z.literal('unavailable') }), 'Database unreachable'),
    },
  });

  open({
    method: 'post',
    path: '/api/auth/register',
    tags: ['Auth'],
    summary: 'Create a user account',
    request: body(registerRequestSchema),
    responses: {
      201: json(AuthResponse, 'Registered and signed in'),
      400: failure('Validation failed'),
      409: failure('EMAIL_TAKEN'),
      429: failure('Too many attempts'),
    },
  });
  open({
    method: 'post',
    path: '/api/auth/login',
    tags: ['Auth'],
    summary: 'Sign in with email and password',
    request: body(loginRequestSchema),
    responses: {
      200: json(AuthResponse, 'Signed in'),
      401: failure('INVALID_CREDENTIALS'),
      429: failure('Too many attempts'),
    },
  });

  signedIn({
    method: 'get',
    path: '/api/events',
    tags: ['Events'],
    summary: 'List upcoming events, soonest first',
    request: { query: paginationQuerySchema },
    responses: { 200: json(paginated(Event), 'A page of upcoming events') },
  });
  signedIn({
    method: 'get',
    path: '/api/events/search',
    tags: ['Events'],
    summary: 'Search upcoming events; filters combine with AND',
    // The refinements only cross-check fields; document the underlying object.
    request: { query: searchEventsQuerySchema.innerType().innerType() },
    responses: {
      200: json(paginated(Event), 'Matching events'),
      400: failure('Invalid filter'),
    },
  });
  adminOnly({
    method: 'post',
    path: '/api/events',
    tags: ['Events'],
    summary: 'Create an event (admin)',
    request: body(createEventRequestSchema),
    responses: {
      201: json(Event, 'Created'),
      400: failure('Validation failed or start in the past'),
      409: failure('DUPLICATE_EVENT_CODE'),
    },
  });
  adminOnly({
    method: 'put',
    path: '/api/events/{id}',
    tags: ['Events'],
    summary: 'Update event details (admin)',
    request: { params: idParamsSchema, ...body(updateEventRequestSchema) },
    responses: {
      200: json(Event, 'Updated'),
      400: failure('Validation failed'),
      404: failure('EVENT_NOT_FOUND'),
      409: failure('DUPLICATE_EVENT_CODE'),
    },
  });
  adminOnly({
    method: 'delete',
    path: '/api/events/{id}',
    tags: ['Events'],
    summary: 'Delete an event without confirmed bookings (admin)',
    request: { params: idParamsSchema },
    responses: {
      204: { description: 'Deleted' },
      404: failure('EVENT_NOT_FOUND'),
      409: failure('EVENT_HAS_BOOKINGS'),
    },
  });
  adminOnly({
    method: 'post',
    path: '/api/events/{id}/add-seats',
    tags: ['Events'],
    summary: 'Increase seats available (admin)',
    request: { params: idParamsSchema, ...body(addSeatsRequestSchema) },
    responses: {
      200: json(Event, 'Updated event'),
      400: failure('Validation failed'),
      404: failure('EVENT_NOT_FOUND'),
    },
  });

  signedIn({
    method: 'post',
    path: '/api/events/{id}/book',
    tags: ['Bookings'],
    summary: 'Book tickets; seats are taken atomically',
    request: { params: idParamsSchema, ...body(bookTicketsRequestSchema) },
    responses: {
      201: json(Booking, 'Booked'),
      400: failure('Validation failed'),
      404: failure('EVENT_NOT_FOUND'),
      409: failure('SEATS_UNAVAILABLE'),
      422: failure('EVENT_ALREADY_STARTED'),
    },
  });
  signedIn({
    method: 'get',
    path: '/api/bookings/me',
    tags: ['Bookings'],
    summary: 'My bookings, newest first',
    request: { query: paginationQuerySchema },
    responses: { 200: json(paginated(Booking), 'A page of my bookings') },
  });
  signedIn({
    method: 'post',
    path: '/api/bookings/{id}/cancel',
    tags: ['Bookings'],
    summary: 'Cancel my booking and release its seats',
    request: { params: idParamsSchema },
    responses: {
      200: json(Booking, 'Cancelled'),
      403: failure('NOT_BOOKING_OWNER'),
      404: failure('BOOKING_NOT_FOUND'),
      409: failure('BOOKING_ALREADY_CANCELLED'),
      422: failure('EVENT_ALREADY_STARTED'),
    },
  });

  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'Event Booking API',
      version: '1.0.0',
      description:
        'Money is returned as rupee strings with the exact integer paise alongside. ' +
        'Errors share one body: { error: { code, message, details } }.',
    },
  });
}

let cached: ReturnType<typeof buildDocument> | undefined;

/** Generated from the same Zod schemas that validate requests, so the docs cannot drift. */
export function openApiDocument(): ReturnType<typeof buildDocument> {
  cached ??= buildDocument();
  return cached;
}
