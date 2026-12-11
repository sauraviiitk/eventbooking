import type {
  AddSeatsRequest,
  CreateEventRequest,
  UpdateEventRequest,
} from '@event-booking/contracts';
import type { RequestHandler } from 'express';
import type { AddSeats } from '@/application/events/AddSeats';
import type { CreateEvent } from '@/application/events/CreateEvent';
import type { DeleteEvent } from '@/application/events/DeleteEvent';
import type { ListUpcomingEvents } from '@/application/events/ListUpcomingEvents';
import type { SearchEvents, SearchEventsInput } from '@/application/events/SearchEvents';
import type { UpdateEvent } from '@/application/events/UpdateEvent';
import type { PageRequest } from '@/application/shared/Page';
import { validated } from '../middleware/validate';
import { toEventDto, toPage } from '../presenters';

type ParsedCreate = Omit<CreateEventRequest, 'price'> & { price: string };
type ParsedUpdate = Omit<UpdateEventRequest, 'price'> & { price?: string };

type ParsedSearch = Omit<SearchEventsInput, 'from' | 'to'> & { from?: string; to?: string };

export interface EventUseCases {
  listUpcoming: ListUpcomingEvents;
  search: SearchEvents;
  create: CreateEvent;
  update: UpdateEvent;
  delete: DeleteEvent;
  addSeats: AddSeats;
}

export class EventsController {
  constructor(private readonly useCases: EventUseCases) {}

  list: RequestHandler = async (req, res) => {
    const page = await this.useCases.listUpcoming.execute(validated<PageRequest>(req, 'query'));
    res.json(toPage(page, toEventDto));
  };

  search: RequestHandler = async (req, res) => {
    const { from, to, ...rest } = validated<ParsedSearch>(req, 'query');
    const page = await this.useCases.search.execute({
      ...rest,
      ...(from ? { from: new Date(from) } : {}),
      ...(to ? { to: new Date(to) } : {}),
    });
    res.json(toPage(page, toEventDto));
  };

  create: RequestHandler = async (req, res) => {
    const body = validated<ParsedCreate>(req, 'body');
    const event = await this.useCases.create.execute({
      ...body,
      startsAt: new Date(body.startsAt),
    });
    res.status(201).json(toEventDto(event));
  };

  update: RequestHandler = async (req, res) => {
    const { id } = validated<{ id: string }>(req, 'params');
    const { startsAt, ...rest } = validated<ParsedUpdate>(req, 'body');
    const event = await this.useCases.update.execute({
      id,
      changes: { ...rest, ...(startsAt ? { startsAt: new Date(startsAt) } : {}) },
    });
    res.json(toEventDto(event));
  };

  addSeats: RequestHandler = async (req, res) => {
    const { id } = validated<{ id: string }>(req, 'params');
    const { seats } = validated<AddSeatsRequest>(req, 'body');
    const event = await this.useCases.addSeats.execute({ eventId: id, seats });
    res.json(toEventDto(event));
  };

  remove: RequestHandler = async (req, res) => {
    const { id } = validated<{ id: string }>(req, 'params');
    await this.useCases.delete.execute(id);
    res.status(204).end();
  };
}
