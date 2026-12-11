import { DEMO_USER, expect, test } from './support';

test('a user books tickets, sees them in My bookings and cancels them', async ({
  page,
  signInAs,
}) => {
  await signInAs(DEMO_USER);

  const card = page
    .getByRole('article')
    .filter({ has: page.getByRole('button', { name: 'Book tickets', disabled: false }) })
    .first();
  const eventName = (await card.getByRole('heading').first().textContent())?.trim() ?? '';
  expect(eventName).not.toBe('');

  await card.getByRole('button', { name: 'Book tickets' }).click();
  await page.getByRole('button', { name: 'Increase tickets' }).click();
  await page.getByRole('button', { name: /^Confirm booking/ }).click();
  await expect(page.getByText('Booking confirmed')).toBeVisible();

  await page.getByRole('link', { name: 'My bookings' }).click();
  const booking = page
    .getByRole('article')
    .filter({ hasText: eventName })
    .filter({ has: page.getByRole('button', { name: 'Cancel booking' }) })
    .first();
  await expect(booking).toBeVisible();

  await booking.getByRole('button', { name: 'Cancel booking' }).click();
  await page
    .getByRole('heading', { name: 'Cancel this booking?' })
    .locator('xpath=ancestor::*[@role="dialog"][1]')
    .getByRole('button', { name: 'Cancel booking' })
    .click();
  await expect(page.getByText('Booking cancelled')).toBeVisible();
});
