import { ADMIN, expect, test, uniqueSuffix } from './support';

function inThirtyDays() {
  const date = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T19:30`;
}

test('an admin creates an event, adds seats and deletes it', async ({ page, signInAs }) => {
  const code = `E2E-${uniqueSuffix()}`;
  const name = `E2E Showcase ${code}`;

  await signInAs(ADMIN);
  await page.getByRole('link', { name: 'Admin' }).click();
  await expect(page.getByRole('heading', { name: 'Manage events' })).toBeVisible();

  await page.getByRole('link', { name: 'New event' }).click();
  await page.getByLabel('Event code').fill(code);
  await page.getByLabel(/^Name/).fill(name);
  await page.getByLabel('Venue').fill('Test Hall, Pune');
  await page.getByText('Conference', { exact: true }).click();
  await page.getByLabel('Starts at').fill(inThirtyDays());
  await page.getByLabel('Ticket price').fill('250');
  await page.getByLabel('Total seats').fill('40');
  await page.getByRole('button', { name: 'Create event' }).click();

  await expect(page.getByText(`Created ${name}`)).toBeVisible();

  await page.getByPlaceholder('Search by name').fill(name);
  const row = page.getByRole('row').filter({ hasText: code });
  await expect(row).toBeVisible();
  await expect(row).toContainText('₹250.00');

  await row.getByRole('button', { name: 'Add seats' }).click();
  await page.getByRole('button', { name: '+10', exact: true }).click();
  await page.getByRole('button', { name: 'Add seats', exact: true }).last().click();
  await expect(page.getByText(`Added 10 seats to ${name}`)).toBeVisible();
  await expect(row).toContainText('50');

  await row.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Delete event' }).click();
  await expect(page.getByText('Event deleted')).toBeVisible();
  await expect(row).toHaveCount(0);
});
