import { test as base, expect, type Page } from '@playwright/test';

export interface Credentials {
  email: string;
  password: string;
}

export const DEMO_USER: Credentials = {
  email: process.env.E2E_USER_EMAIL ?? 'user@example.com',
  password: process.env.E2E_USER_PASSWORD ?? 'User12345',
};

export const ADMIN: Credentials = {
  email: process.env.E2E_ADMIN_EMAIL ?? 'admin@example.com',
  password: process.env.E2E_ADMIN_PASSWORD ?? 'Admin12345',
};

const SESSION_KEY = 'event-booking.session';

/** Logs in through the form; used where the login journey itself is under test. */
export async function logInWithForm(page: Page, who: Credentials) {
  await page.goto('/login');
  await page.getByLabel(/^Email/).fill(who.email);
  await page.getByLabel(/^Password/).fill(who.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
}

/** A suffix that keeps data created by repeated runs from colliding. */
export function uniqueSuffix() {
  return Date.now().toString(36).toUpperCase().slice(-6);
}

/**
 * `signInAs` starts the page already signed in. Each worker logs in through the API once
 * per account and reuses the session, so the suite stays under the API's auth rate limit.
 */
export const test = base.extend<
  { signInAs: (who: Credentials) => Promise<void> },
  { sessions: Map<string, string> }
>({
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures must destructure their dependencies
  sessions: [async ({}, use) => use(new Map()), { scope: 'worker' }],

  signInAs: async ({ page, sessions, playwright, baseURL }, use) => {
    await use(async (who) => {
      let stored = sessions.get(who.email);
      if (!stored) {
        const api = await playwright.request.newContext({ baseURL });
        const response = await api.post('/api/auth/login', { data: who });
        expect(response.ok(), `log in as ${who.email}`).toBe(true);
        stored = JSON.stringify(await response.json());
        sessions.set(who.email, stored);
        await api.dispose();
      }
      await page.addInitScript(([key, value]) => window.sessionStorage.setItem(key, value), [
        SESSION_KEY,
        stored,
      ] as const);
      await page.goto('/');
      await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
    });
  },
});

export { expect };
