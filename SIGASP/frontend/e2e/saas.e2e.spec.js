import { expect, test } from "@playwright/test";

async function loginAsAdmin(page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@sigasp.local");
  await page.getByLabel("Mot de passe").fill("Admin123!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
}

test.describe("SIGASP SaaS workflow e2e", () => {
  test("creates and removes an organization from the organizations page", async ({ page }) => {
    const suffix = Date.now().toString().slice(-5);
    const organizationName = `E2E Org ${suffix}`;

    await loginAsAdmin(page);
    await page.getByRole("link", { name: "Organisations" }).click();
    await expect(page.getByRole("heading", { name: "Organisations" }).first()).toBeVisible();

    await page.getByLabel(/Nom/i).fill(organizationName);
    await page.getByLabel(/Pays/i).fill("Niger");
    const createButton = page.getByRole("button", { name: /Créer/i }).first();
    await expect(createButton).toBeVisible();

    const createResponsePromise = page.waitForResponse(
      (response) => response.url().includes("/api/organizations") && response.request().method() === "POST"
    );

    await createButton.click();
    const createResponse = await createResponsePromise;
    const request = createResponse.request();
    console.log('create request url', request.url());
    console.log('create request method', request.method());
    console.log('create request headers', {
      authorization: request.headers()['authorization'],
      accept: request.headers()['accept'],
      'content-type': request.headers()['content-type']
    });
    console.log('create response status', createResponse.status());
    console.log('create response body', await createResponse.text());

    await expect(createResponse.ok()).toBeTruthy();

    await expect(page.locator("tr", { hasText: organizationName })).toBeVisible();

    const organizationRow = page.locator("tr", { hasText: organizationName });
    await organizationRow.getByRole("button", { name: "Supprimer" }).click();
    await expect(page.getByText("Supprimer l'organisation")).toBeVisible();
    await page.locator("div", { hasText: "Supprimer l'organisation" }).getByRole("button", { name: "Supprimer" }).click();
    await expect(page.getByText(organizationName)).toHaveCount(0);
  });

  test("opens subscriptions page and shows SaaS plan status cards", async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole("link", { name: "Abonnements" }).click();
    await expect(page.getByRole("heading", { name: "Abonnements" }).first()).toBeVisible();
    await expect(page.getByText("Plan actif")).toBeVisible();
    await expect(page.locator("th", { hasText: "Prix mensuel" })).toBeVisible();
    await expect(page.getByText(/Aucun abonnement actif|Abonnement actif|Géré par le module Abonnements/i)).toBeVisible();
  });
});
