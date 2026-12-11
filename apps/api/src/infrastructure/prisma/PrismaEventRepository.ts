import { Prisma, type Event as EventRow } from '@prisma/client';
import type {
  DeleteEventResult,
  EventDetailsChanges,
  EventReader,
  EventSearchQuery,
  EventWriter,
  NewEvent,
  UpcomingEventsQuery,
} from '@/application/ports/EventRepository';
import type { Page } from '@/application/shared/Page';
import type { Event } from '@/domain/event/Event';
import type { EventCode } from '@/domain/event/EventCode';
import { DuplicateEventCodeError } from '@/domain/event/errors';
import { type DbClient, isUniqueViolation } from './client';
import { buildEventWhere } from './eventFilters';

export function toDomainEvent(row: EventRow): Event {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.startsAt,
    pricePaise: row.pricePaise,
    seatsAvailable: row.seatsAvailable,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function isRecordNotFound(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}

export class PrismaEventRepository implements EventReader, EventWriter {
  constructor(private readonly db: DbClient) {}

  async findById(id: string): Promise<Event | null> {
    const row = await this.db.event.findUnique({ where: { id } });
    return row ? toDomainEvent(row) : null;
  }

  async findByCode(code: EventCode): Promise<Event | null> {
    const row = await this.db.event.findUnique({ where: { code: code.value } });
    return row ? toDomainEvent(row) : null;
  }

  async listUpcoming({ now, page, limit }: UpcomingEventsQuery): Promise<Page<Event>> {
    const where = { startsAt: { gt: now } };
    const [rows, total] = await Promise.all([
      this.db.event.findMany({
        where,
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.db.event.count({ where }),
    ]);
    return { data: rows.map(toDomainEvent), page, limit, total };
  }

  async search(query: EventSearchQuery): Promise<Page<Event>> {
    const where = buildEventWhere(query);
    const { page, limit } = query;
    const [rows, total] = await Promise.all([
      this.db.event.findMany({
        where,
        orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.db.event.count({ where }),
    ]);
    return { data: rows.map(toDomainEvent), page, limit, total };
  }

  async create(input: NewEvent): Promise<Event> {
    try {
      const row = await this.db.event.create({
        data: { ...input, code: input.code.value },
      });
      return toDomainEvent(row);
    } catch (error) {
      throw this.translate(error, input.code.value);
    }
  }

  async update(id: string, changes: EventDetailsChanges): Promise<Event | null> {
    const { code, ...rest } = changes;
    try {
      const row = await this.db.event.update({
        where: { id },
        data: { ...rest, ...(code ? { code: code.value } : {}) },
      });
      return toDomainEvent(row);
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw this.translate(error, code?.value ?? '');
    }
  }

  async delete(id: string): Promise<DeleteEventResult> {
    const { count } = await this.db.event.deleteMany({ where: { id } });
    return count > 0 ? 'deleted' : 'not_found';
  }

  private translate(error: unknown, code: string): unknown {
    return isUniqueViolation(error) ? new DuplicateEventCodeError(code) : error;
  }
}
