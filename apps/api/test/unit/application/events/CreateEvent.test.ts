import { beforeEach, describe, expect, it } from 'vitest';
import { CreateEvent, type CreateEventInput } from '@/application/events/CreateEvent';
import {
  DuplicateEventCodeError,
  EventInPastError,
  InvalidEventCodeError,
  InvalidSeatCountError,
} from '@/domain/event/errors';
import { InvalidMoneyError } from '@/domain/shared/errors';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';
import { FIXED_NOW, FixedClock } from '@test/support/FixedClock';
import { shift } from '@test/support/time';

describe('CreateEvent', () => {
  let events: InMemoryEventRepository;
  let createEvent: CreateEvent;

  const input = (overrides: Partial<CreateEventInput> = {}): CreateEventInput => ({
    code: 'coldplay-mum',
    name: '  Coldplay Live ',
    venue: 'DY Patil Stadium',
    category: 'CONCERT',
    startsAt: shift(FIXED_NOW, '30d'),
    price: '4999.50',
    seats: 500,
    ...overrides,
  });

  beforeEach(() => {
    events = new InMemoryEventRepository();
    createEvent = new CreateEvent(events, new FixedClock());
  });

  it('creates an event with a normalised code and the price in paise', async () => {
    const event = await createEvent.execute(input());

    expect(event).toMatchObject({
      code: 'COLDPLAY-MUM',
      name: 'Coldplay Live',
      pricePaise: 499_950,
      seatsAvailable: 500,
    });
    expect(events.events.size).toBe(1);
  });

  it('rejects an invalid code, price or seat count', async () => {
    await expect(createEvent.execute(input({ code: 'x' }))).rejects.toThrow(InvalidEventCodeError);
    await expect(createEvent.execute(input({ price: '-5' }))).rejects.toThrow(InvalidMoneyError);
    await expect(createEvent.execute(input({ seats: -1 }))).rejects.toThrow(InvalidSeatCountError);
    await expect(createEvent.execute(input({ seats: 2.5 }))).rejects.toThrow(InvalidSeatCountError);
    expect(events.events.size).toBe(0);
  });

  it('rejects an event that starts in the past or right now', async () => {
    await expect(createEvent.execute(input({ startsAt: shift(FIXED_NOW, '-1m') }))).rejects.toThrow(
      EventInPastError,
    );
    await expect(createEvent.execute(input({ startsAt: FIXED_NOW }))).rejects.toThrow(
      EventInPastError,
    );
  });

  it('rejects creating an event with an existing code, ignoring case', async () => {
    await createEvent.execute(input({ code: 'IPL-FINAL' }));

    await expect(createEvent.execute(input({ code: 'ipl-final' }))).rejects.toThrow(
      DuplicateEventCodeError,
    );
    expect(events.events.size).toBe(1);
  });
});
