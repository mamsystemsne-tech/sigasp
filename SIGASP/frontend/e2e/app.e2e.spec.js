import { expect, test } from "@playwright/test";

async function loginAsAdmin(page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@sigasp.local");
  await page.getByLabel("Mot de passe").fill("Admin123!");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
}

test.describe("SIGASP frontend e2e", () => {
  test("login and module navigation", async ({ page }) => {
    await loginAsAdmin(page);

    await page.getByRole("link", { name: "Produits" }).click();
    await expect(page.getByRole("heading", { name: "Produits", exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Fournisseurs" }).click();
    await expect(page.getByRole("heading", { name: "Fournisseurs" }).first()).toBeVisible();

    await page.getByRole("link", { name: "Stock" }).click();
    await expect(page.getByRole("heading", { name: "Stock", exact: true })).toBeVisible();

    await page.getByRole("link", { name: "Paiements" }).click();
    await expect(page.getByRole("heading", { name: "Paiements", exact: true })).toBeVisible();
  });

  test("create supplier, product and stock movement", async ({ page }) => {
    const suffix = Date.now().toString().slice(-6);
    const supplierCode = `SUP-E2E${suffix}`;
    const productSku = `PRD-TEST-${suffix.slice(-3)}`;

    await loginAsAdmin(page);

    await page.getByRole("link", { name: "Fournisseurs" }).click();
    await page.getByPlaceholder("Code").fill(supplierCode);
    await page.getByPlaceholder("Nom").fill(`Fournisseur E2E ${suffix}`);
    await page.getByPlaceholder("Email").fill(`supplier.e2e.${suffix}@example.com`);
    await page.getByPlaceholder("Telephone").fill("+22790000000");
    await page.getByPlaceholder("Adresse").fill("Niamey");
    await page.getByRole("button", { name: "Ajouter le fournisseur" }).click();
    await expect(page.getByText(supplierCode)).toBeVisible();

    await page.getByRole("link", { name: "Produits" }).click();
    await page.getByRole("button", { name: "Ouvrir le formulaire de produit" }).click();
    await page.getByPlaceholder("PRD-IT-001").fill(productSku);
    await page.getByPlaceholder("Nom du produit").fill(`Produit E2E ${suffix}`);
    await page.getByPlaceholder("Unité de mesure").fill("piece");
    await page.getByPlaceholder("Prix unitaire").fill("1500");
    await page.getByPlaceholder("Seuil d'alerte").fill("1");
    await page.getByPlaceholder("Description").fill("Produit de test e2e");
    await page.getByRole("button", { name: "Enregistrer les produits" }).click();
    await expect(page.getByText(productSku)).toBeVisible();

    await page.getByRole("link", { name: "Stock" }).click();
    const productSelect = page.locator("select").first();
    const productOptionValue = await productSelect
      .locator("option")
      .filter({ hasText: productSku })
      .first()
      .getAttribute("value");
    await productSelect.selectOption(productOptionValue || "");
    await page.locator("select").nth(1).selectOption("IN");
    await page.getByPlaceholder("Quantite").fill("2");
    await page.getByPlaceholder("Reference").fill(`E2E-STK-${suffix}`);
    await page.getByPlaceholder("Motif").fill("Initialisation stock e2e");
    await page.getByRole("button", { name: "Ajouter le mouvement" }).click();
    await expect(page.getByText("Initialisation stock e2e")).toBeVisible();
  });

  test("opens offline sync panel", async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole("button", { name: /Synchronisation|conflit|echec|attente/i }).click();
    await expect(page.getByText("Pilotage de la file offline")).toBeVisible();
  });
});
