import { expect, test } from '@playwright/test';
import { DEMO_USER, logInWithForm, uniqueSuffix } from './support';

test('a visitor registers, logs out and logs back in', async ({ page }) => {
  const email = `e2e-${uniqueSuffix().toLowerCase()}@example.com`;
  const password = 'Secret123';

  await page.goto('/register');
  await page.getByLabel('Full name').fill('E2E Visitor');
  await page.getByLabel(/^Email/).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
  await expect(page.getByText('E2E Visitor')).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await logInWithForm(page, { email, password });
});

test('wrong credentials show an error and keep the visitor on the login page', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel(/^Email/).fill(DEMO_USER.email);
  await page.getByLabel(/^Password/).fill('not-the-password');
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('signed-out visitors are sent to the login page', async ({ page }) => {
  await page.goto('/bookings');
  await expect(page).toHaveURL(/\/login$/);
});
