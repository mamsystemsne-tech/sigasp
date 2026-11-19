const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

const routes = ['/dashboard/v1', '/dashboard/v2', '/invoice', '/calendar', '/inbox', '/chat', '/forms/basic', '/uikits/buttons', '/tables/list'];
const email = process.env.E2E_EMAIL || 'admin@example.test';
const password = process.env.E2E_PASSWORD || 'template-local-development';

async function signIn(page) {
  await page.goto('/sessions/signin');
  await page.locator('html[data-app-hydrated="true"]').waitFor();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/dashboard\/v1/);
}

test.describe('accessibility regression', () => {
  for (const route of routes) {
    test(`${route} has no serious accessibility violations`, async ({ page }) => {
      await signIn(page);
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      const serious = results.violations.filter(({ impact }) => impact === 'serious' || impact === 'critical');
      expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
    });
  }
});
