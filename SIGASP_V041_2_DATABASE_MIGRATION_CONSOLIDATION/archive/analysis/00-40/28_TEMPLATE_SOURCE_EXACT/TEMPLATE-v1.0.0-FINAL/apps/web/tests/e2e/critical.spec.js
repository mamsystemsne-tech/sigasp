const { test, expect } = require("@playwright/test");
const email = process.env.E2E_EMAIL || "admin@example.test";
const password = process.env.E2E_PASSWORD || "template-local-development";

async function signIn(page) {
  await page.goto("/sessions/signin");
  await page.locator('html[data-app-hydrated="true"]').waitFor();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/dashboard\/v1/);
}

test("signs in and exposes the dashboard", async ({ page }) => {
  await signIn(page);
  await expect(page.getByText("Invoice total")).toBeVisible();
});

test("navigates with the mobile sidebar and closes it with Escape", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "mobile-only");
  await signIn(page);
  await page.getByLabel("Ouvrir la navigation").click();
  await expect(page.getByLabel("Navigation principale")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Ouvrir la navigation")).toHaveAttribute("aria-expanded", "false");
});

test("keeps critical pages free of horizontal overflow at supported widths", async ({ page }) => {
  await signIn(page);
  for (const width of [360, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/dashboard/v1", "/invoice", "/calendar", "/chat"]) {
      await page.goto(path);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  }
});
