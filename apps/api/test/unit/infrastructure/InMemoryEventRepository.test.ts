import { describeEventRepositoryContract } from '@test/support/contracts/eventRepositoryContract';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';

describeEventRepositoryContract('InMemoryEventRepository', () => new InMemoryEventRepository());
