import { expect, test } from "@playwright/test";

function createUnsignedJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${header}.${body}.`;
}

const auditorUser = {
  id: 9,
  fullName: "Auditeur",
  email: "auditor@sigasp.local",
  role: "AUDITOR",
  organizationId: 1,
  tenantId: "tenant-demo"
};

async function mockAuditorApi(page) {
  await page.route("**/api/auth/login", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        token: createUnsignedJwt({
          sub: auditorUser.id,
          role: auditorUser.role,
          exp: Math.floor(Date.now() / 1000) + 3600
        }),
        user: auditorUser
      })
    });
  });

  await page.route("**/api/auth/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(auditorUser)
    });
  });

  await page.route("**/api/organizations/current", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: 1,
        name: "SIGASP Demo Organization",
        plan: "BASIC",
        subscription_status: "ACTIVE"
      })
    });
  });

  await page.route("**/api/dashboard/metrics", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        totalProducts: 1,
        totalSuppliers: 1,
        totalPurchases: 0,
        totalPayments: 0,
        stockValue: 0,
        lowStockCount: 0,
        monthlyPurchases: [],
        paymentBreakdown: [],
        stockByProduct: []
      })
    });
  });

  await page.route("**/api/alerts/smart/active", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });

  await page.route("**/api/subscriptions/active", async (route) => {
    await route.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  });

  await page.route("**/api/products/manufacturers", async (route) => {
    await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });

  await page.route("**/api/products", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        {
          id: 1,
          sku: "PRD-AUDIT-001",
          name: "Produit audit",
          unit: "piece",
          unitPrice: 100,
          reorderLevel: 1,
          current_stock: 4,
          categoryCode: "AUDIT",
          productTypeCode: "CONTROL",
          qualityCategory: "STANDARD",
          channels: [],
          serviceCapabilities: [],
          batchTracking: false,
          expiryTracking: false,
          coldChainRequired: false,
          narcoticControlled: false
        }
      ])
    });
  });
}

async function loginAsAuditor(page) {
  await mockAuditorApi(page);
  await page.goto("/login");
  await page.getByLabel("Email").fill("auditor@sigasp.local");
  await page.getByLabel("Mot de passe").fill("Admin123!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
}

test.describe("SIGASP RBAC UI", () => {
  test("keeps AUDITOR read-only in navigation and product workflow", async ({ page }) => {
    await loginAsAuditor(page);

    await expect(page.getByRole("link", { name: "Produits" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Utilisateurs" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Debug SQLite" })).toHaveCount(0);

    await page.getByRole("link", { name: "Produits" }).click();
    await expect(page.getByRole("heading", { name: "Produits", exact: true })).toBeVisible();
    await expect(page.getByText("PRD-AUDIT-001")).toBeVisible();
    await expect(page.getByRole("button", { name: "Ouvrir le formulaire de produit" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Modifier" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Supprimer" })).toHaveCount(0);
  });
});
