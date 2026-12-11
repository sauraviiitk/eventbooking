import type { CreateEventRequest, UpdateEventRequest } from '@event-booking/contracts';
import type { RequestHandler } from 'express';
import type { CreateEvent } from '@/application/events/CreateEvent';
import type { DeleteEvent } from '@/application/events/DeleteEvent';
import type { ListUpcomingEvents } from '@/application/events/ListUpcomingEvents';
import type { UpdateEvent } from '@/application/events/UpdateEvent';
import type { PageRequest } from '@/application/shared/Page';
import { validated } from '../middleware/validate';
import { toEventDto, toPage } from '../presenters';

type ParsedCreate = Omit<CreateEventRequest, 'price'> & { price: string };
type ParsedUpdate = Omit<UpdateEventRequest, 'price'> & { price?: string };

export interface EventUseCases {
  listUpcoming: ListUpcomingEvents;
  create: CreateEvent;
  update: UpdateEvent;
  delete: DeleteEvent;
}

export class EventsController {
  constructor(private readonly useCases: EventUseCases) {}

  list: RequestHandler = async (req, res) => {
    const page = await this.useCases.listUpcoming.execute(validated<PageRequest>(req, 'query'));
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

  remove: RequestHandler = async (req, res) => {
    const { id } = validated<{ id: string }>(req, 'params');
    await this.useCases.delete.execute(id);
    res.status(204).end();
  };
}
