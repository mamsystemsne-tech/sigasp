import { expect, test } from "@playwright/test";

test("login renders accessibly and protected dashboard redirects", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: /LIBRARY$/ })).toBeVisible();
  await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
  await expect(page.getByLabel("Mot de passe")).toBeVisible();
  expect((await page.request.get("/gull-assets/images/logo.png")).status()).toBe(200);

  const protectedResponse = await page.request.get("/dashboard/v2", { maxRedirects: 0 });
  expect(protectedResponse.status()).toBe(307);
  expect(protectedResponse.headers().location).toMatch(/\/login\?reason=unauthenticated/);
});
