const { test, expect } = require('@playwright/test');

const email = process.env.E2E_EMAIL || 'admin@example.test';
const password = process.env.E2E_PASSWORD || 'template-local-development';

const viewports = [
  { name: 'mobile-small', width: 360, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'laptop', width: 1024, height: 768 },
  { name: 'desktop-small', width: 1280, height: 800 },
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'desktop-wide', width: 1920, height: 1080 },
];

const routes = [
  '/dashboard/v1',
  '/dashboard/v2',
  '/dashboard/v3',
  '/dashboard/v4',
  '/invoice',
  '/calendar',
  '/inbox',
  '/chat',
  '/forms/basic',
  '/forms/wizard',
  '/uikits/buttons',
  '/uikits/cards',
  '/tables/list',
  '/tables/full',
  '/tables/paging',
  '/tables/filter',
];

async function signIn(page) {
  await page.goto('/sessions/signin');
  await page.locator('html[data-app-hydrated="true"]').waitFor();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard\/v1/);
}

for (const viewport of viewports) {
  test.describe(`${viewport.name} visual regression`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const route of routes) {
      test(`${route} matches the expected UI`, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'desktop', 'viewport matrix runs once');
        await signIn(page);
        await page.goto(route);
        await expect(page.locator('main')).toBeVisible({ timeout: 10000 });
        await expect(page).toHaveScreenshot(`${viewport.name}-${route.replace(/\//g, '-').replace(/^-/,'')}.png`, { animations: 'disabled' });
      });
    }
  });
}
