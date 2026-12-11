import { randomUUID } from 'node:crypto';
import { describeBookingRepositoryContract } from '@test/support/contracts/bookingRepositoryContract';
import { InMemoryBookingRepository } from '@test/support/fakes/InMemoryBookingRepository';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';

describeBookingRepositoryContract('InMemoryBookingRepository', () => {
  const events = new InMemoryEventRepository();
  return {
    bookings: new InMemoryBookingRepository(events),
    createEvent: (event) => events.create(event),
    createUser: async () => randomUUID(),
  };
});
