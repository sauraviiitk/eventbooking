import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import type {
  EventReader,
  EventSearchQuery,
  EventWriter,
} from '@/application/ports/EventRepository';
import { EventCode } from '@/domain/event/EventCode';
import { DuplicateEventCodeError } from '@/domain/event/errors';
import { anEvent } from '../builders/EventBuilder';
import { FIXED_NOW } from '../FixedClock';
import { shift } from '../time';

type EventRepository = EventReader & EventWriter;

/**
 * The behaviour every EventRepository must have. Running it against both the in-memory fake and
 * the Prisma adapter proves they are interchangeable (Liskov substitution).
 */
export function describeEventRepositoryContract(
  name: string,
  createRepository: () => Promise<EventRepository> | EventRepository,
): void {
  describe(`${name} (event repository contract)`, () => {
    let repo: EventRepository;

    beforeEach(async () => {
      repo = await createRepository();
    });

    it('creates an event and finds it by id and by code', async () => {
      const created = await repo.create(
        anEvent().withCode('jazz-nite').named('Jazz Night').withSeats(25).build(),
      );

      expect(created).toMatchObject({ code: 'JAZZ-NITE', name: 'Jazz Night', seatsAvailable: 25 });
      expect(await repo.findById(created.id)).toEqual(created);
      expect(await repo.findByCode(EventCode.of('jazz-nite'))).toEqual(created);
    });

    it('returns null for an unknown id or code', async () => {
      expect(await repo.findById(randomUUID())).toBeNull();
      expect(await repo.findByCode(EventCode.of('NOPE-000'))).toBeNull();
    });

    it('rejects creating a second event with the same code', async () => {
      await repo.create(anEvent().withCode('SAME-CODE').build());

      await expect(repo.create(anEvent().withCode('SAME-CODE').build())).rejects.toThrow(
        DuplicateEventCodeError,
      );
    });

    it('updates details and returns null for an unknown id', async () => {
      const created = await repo.create(anEvent().named('Before').build());

      const updated = await repo.update(created.id, { name: 'After', pricePaise: 1234 });

      expect(updated).toMatchObject({ id: created.id, name: 'After', pricePaise: 1234 });
      expect(await repo.update(randomUUID(), { name: 'x' })).toBeNull();
    });

    it("rejects updating an event to another event's code", async () => {
      await repo.create(anEvent().withCode('FIRST-01').build());
      const second = await repo.create(anEvent().withCode('SECOND-02').build());

      await expect(repo.update(second.id, { code: EventCode.of('FIRST-01') })).rejects.toThrow(
        DuplicateEventCodeError,
      );
    });

    it('lists upcoming events soonest first with pagination totals', async () => {
      await repo.create(anEvent().named('Later').startingIn('5d').build());
      await repo.create(anEvent().named('Past').startingIn('-2h').build());
      await repo.create(anEvent().named('Soon').startingIn('1h').build());
      await repo.create(anEvent().named('Middle').startingIn('2d').build());

      const first = await repo.listUpcoming({ now: FIXED_NOW, page: 1, limit: 2 });
      const second = await repo.listUpcoming({ now: FIXED_NOW, page: 2, limit: 2 });

      expect(first.data.map((e) => e.name)).toEqual(['Soon', 'Middle']);
      expect(second.data.map((e) => e.name)).toEqual(['Later']);
      expect(first).toMatchObject({ page: 1, limit: 2, total: 3 });
    });

    it('deletes an event once', async () => {
      const created = await repo.create(anEvent().build());

      expect(await repo.delete(created.id)).toBe('deleted');
      expect(await repo.delete(created.id)).toBe('not_found');
    });

    describe('search', () => {
      beforeEach(async () => {
        await repo.create(
          anEvent()
            .withCode('JAZZ-MUM')
            .named('Mumbai Jazz Night')
            .at('Blue Frog, Mumbai')
            .inCategory('CONCERT')
            .startingIn('2d')
            .pricedAtPaise(80_000)
            .build(),
        );
        await repo.create(
          anEvent()
            .withCode('TECH-BLR')
            .named('Bengaluru Tech Summit')
            .at('BIEC, Bengaluru')
            .inCategory('CONFERENCE')
            .startingIn('10d')
            .pricedAtPaise(250_000)
            .build(),
        );
        await repo.create(
          anEvent()
            .withCode('JAZZ-OLD')
            .named('Old Jazz Gig')
            .at('Blue Frog, Mumbai')
            .inCategory('CONCERT')
            .startingIn('-1d')
            .pricedAtPaise(10_000)
            .build(),
        );
        await repo.create(
          anEvent()
            .withCode('CRICKET')
            .named('Test Match')
            .at('Wankhede, Mumbai')
            .inCategory('SPORTS')
            .startingIn('20d')
            .pricedAtPaise(50_000)
            .build(),
        );
      });

      const search = (criteria: Partial<EventSearchQuery> = {}) =>
        repo.search({ now: FIXED_NOW, page: 1, limit: 10, ...criteria });
      const codes = async (criteria: Partial<EventSearchQuery> = {}) =>
        (await search(criteria)).data.map((event) => event.code);

      it('returns only upcoming events, soonest first, when no filter is given', async () => {
        expect(await codes()).toEqual(['JAZZ-MUM', 'TECH-BLR', 'CRICKET']);
      });

      it('matches part of the name, ignoring case', async () => {
        expect(await codes({ name: 'jAzZ' })).toEqual(['JAZZ-MUM']);
      });

      it('matches part of the venue, ignoring case', async () => {
        expect(await codes({ venue: 'mumbai' })).toEqual(['JAZZ-MUM', 'CRICKET']);
      });

      it('filters by category', async () => {
        expect(await codes({ category: 'CONFERENCE' })).toEqual(['TECH-BLR']);
      });

      it('filters by an inclusive date range', async () => {
        expect(await codes({ from: shift(FIXED_NOW, '5d'), to: shift(FIXED_NOW, '10d') })).toEqual([
          'TECH-BLR',
        ]);
      });

      it('filters by an inclusive price range in paise', async () => {
        expect(await codes({ minPricePaise: 50_000, maxPricePaise: 80_000 })).toEqual([
          'JAZZ-MUM',
          'CRICKET',
        ]);
      });

      it('combines filters with AND', async () => {
        expect(await codes({ venue: 'mumbai', category: 'SPORTS' })).toEqual(['CRICKET']);
      });

      it('paginates results and reports the filtered total', async () => {
        const page = await search({ venue: 'mumbai', limit: 1, page: 2 });

        expect(page).toMatchObject({ page: 2, limit: 1, total: 2 });
        expect(page.data.map((event) => event.code)).toEqual(['CRICKET']);
      });
    });
  });
}
