import { describe, expect, it } from 'vitest';
import { anEvent } from '@test/support/builders';
import {
  eventFormSchema,
  fromEvent,
  toCreateRequest,
  toUpdateRequest,
  type EventFormValues,
} from './eventForm';

const now = new Date('2030-01-01T00:00:00.000Z');
const valid: EventFormValues = {
  code: 'coldplay-mum',
  name: 'Coldplay: Music of the Spheres',
  venue: 'DY Patil Stadium, Mumbai',
  category: 'CONCERT',
  startsAt: '2030-01-24T19:30',
  price: '4999',
  seats: '400',
};

const errorsOf = (values: Partial<EventFormValues>, mode: 'create' | 'edit' = 'create') => {
  const result = eventFormSchema(mode, now).safeParse({ ...valid, ...values });
  return result.success ? {} : result.error.flatten().fieldErrors;
};

describe('eventFormSchema', () => {
  it('accepts a complete event', () => {
    expect(errorsOf({})).toEqual({});
  });

  it.each([
    [{ code: 'AB' }, 'code', 'Code must be at least 3 characters'],
    [{ code: 'BAD CODE' }, 'code', 'Use capital letters, numbers and hyphens'],
    [{ name: 'X' }, 'name', 'Name must be at least 2 characters'],
    [{ category: '' }, 'category', 'Choose a category'],
    [{ startsAt: '' }, 'startsAt', 'Choose a start date and time'],
    [{ startsAt: '2029-12-31T10:00' }, 'startsAt', 'An event must start in the future'],
    [{ price: '12.345' }, 'price', 'Price must be a non-negative amount with at most 2 decimals'],
    [{ seats: '2.5' }, 'seats', 'Seats must be a whole number'],
  ] as const)('rejects %j', (values, field, message) => {
    expect(errorsOf(values)[field]).toEqual([message]);
  });

  it('does not ask for seats when editing', () => {
    expect(errorsOf({ seats: '' }, 'edit')).toEqual({});
  });
});

describe('form conversions', () => {
  it('builds a create request: upper-case code, UTC start, price string and seat number', () => {
    // Tests run in Asia/Kolkata, so 19:30 local is 14:00 UTC.
    expect(toCreateRequest(valid)).toEqual({
      code: 'COLDPLAY-MUM',
      name: 'Coldplay: Music of the Spheres',
      venue: 'DY Patil Stadium, Mumbai',
      category: 'CONCERT',
      startsAt: '2030-01-24T14:00:00.000Z',
      price: '4999',
      seats: 400,
    });
  });

  it('builds an update request without seats', () => {
    expect(toUpdateRequest(valid)).not.toHaveProperty('seats');
  });

  it('fills the form from an event in the viewer zone', () => {
    expect(fromEvent(anEvent({ startsAt: '2030-01-24T14:00:00.000Z', price: '4999.00' }))).toEqual({
      code: 'COLDPLAY-MUM',
      name: 'Coldplay: Music of the Spheres',
      venue: 'DY Patil Stadium, Mumbai',
      category: 'CONCERT',
      startsAt: '2030-01-24T19:30',
      price: '4999.00',
      seats: '',
    });
  });
});
