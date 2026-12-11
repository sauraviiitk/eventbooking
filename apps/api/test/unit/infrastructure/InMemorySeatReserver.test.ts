import { describeSeatReserverContract } from '@test/support/contracts/seatReserverContract';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';

describeSeatReserverContract('InMemoryEventRepository', () => new InMemoryEventRepository());
