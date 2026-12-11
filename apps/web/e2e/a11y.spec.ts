import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { ADMIN, DEMO_USER, expect, test } from './support';

async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(
    serious.flatMap((v) =>
      v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} — ${n.failureSummary ?? ''}`),
    ),
  ).toEqual([]);
}

test('login and register pages have no serious accessibility violations', async ({ page }) => {
  await page.goto('/login');
  await expectNoSeriousViolations(page);
  await page.goto('/register');
  await expectNoSeriousViolations(page);
});

test('user pages have no serious accessibility violations', async ({ page, signInAs }) => {
  await signInAs(DEMO_USER);
  await expectNoSeriousViolations(page);
  await page.getByRole('link', { name: 'My bookings' }).click();
  await expect(page.getByRole('heading', { name: 'My bookings' })).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('admin pages have no serious accessibility violations', async ({ page, signInAs }) => {
  await signInAs(ADMIN);
  await page.goto('/admin/events');
  await expect(page.getByRole('heading', { name: 'Manage events' })).toBeVisible();
  await expectNoSeriousViolations(page);
  await page.goto('/admin/events/new');
  await expectNoSeriousViolations(page);
});
