import { beforeEach, describe, expect, it } from 'vitest';
import { ListUpcomingEvents } from '@/application/events/ListUpcomingEvents';
import { anEvent } from '@test/support/builders/EventBuilder';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';
import { FixedClock } from '@test/support/FixedClock';

describe('ListUpcomingEvents', () => {
  let events: InMemoryEventRepository;
  let clock: FixedClock;
  let listUpcoming: ListUpcomingEvents;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    clock = new FixedClock();
    listUpcoming = new ListUpcomingEvents(events, clock);
    await events.create(anEvent().named('Later').startingIn('3d').build());
    await events.create(anEvent().named('Started').startingIn('-1h').build());
    await events.create(anEvent().named('Soon').startingIn('2h').build());
  });

  it('returns only events that have not started, soonest first', async () => {
    const page = await listUpcoming.execute({ page: 1, limit: 10 });

    expect(page.data.map((event) => event.name)).toEqual(['Soon', 'Later']);
    expect(page.total).toBe(2);
  });

  it('paginates', async () => {
    const second = await listUpcoming.execute({ page: 2, limit: 1 });

    expect(second).toMatchObject({ page: 2, limit: 1, total: 2 });
    expect(second.data.map((event) => event.name)).toEqual(['Later']);
  });

  it('uses the clock, so an event drops out once it starts', async () => {
    clock.advance(3 * 60 * 60 * 1000);

    const page = await listUpcoming.execute({ page: 1, limit: 10 });

    expect(page.data.map((event) => event.name)).toEqual(['Later']);
  });
});
