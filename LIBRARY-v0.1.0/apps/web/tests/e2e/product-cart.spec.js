import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../.env"), quiet: true });

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const prisma = new PrismaClient();
let productId;
let productName;

test.beforeEach(async () => {
  if (!adminEmail || !adminPassword) return;
  const admin = await prisma.user.findUnique({
    where: { email: adminEmail.toLowerCase() },
    select: { id: true, role: true, isActive: true },
  });
  if (!admin || admin.role !== "ADMIN" || !admin.isActive) {
    throw new Error("The configured E2E account must be an active administrator.");
  }
  productName = `E2E Cart ${Date.now()}`;
  const product = await prisma.product.create({
    data: {
      ownerId: admin.id,
      name: productName,
      category: "Validation E2E",
      description: "Temporary cart validation product.",
      stockStatus: "in_stock",
    },
    select: { id: true },
  });
  productId = product.id;
});

test.afterEach(async () => {
  if (productId) {
    await prisma.cartItem.deleteMany({ where: { productId } });
    await prisma.product.deleteMany({ where: { id: productId } });
    productId = undefined;
    productName = undefined;
  }
  await prisma.$disconnect();
});

test("authenticated product cart persists quantity and presents checkout without unconfigured payment", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Local administrator credentials are not configured.");

  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(adminEmail);
  await page.getByLabel("Mot de passe").fill(adminPassword);
  const loginResponsePromise = page.waitForResponse((response) => response.url().endsWith("/api/auth/login"));
  await page.getByRole("button", { name: "Se connecter" }).click();
  expect((await loginResponsePromise).status()).toBe(303);

  await page.goto("/products");
  await expect(page.getByRole("heading", { name: "Catalogue produits" })).toBeVisible();
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1024) {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().right)).toBeLessThanOrEqual(0);
    }
    const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
    expect(dimensions.document, `catalog horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) await page.screenshot({ path: path.join(tmpdir(), `library-products-${width}.png`) });
  }

  await page.getByRole("link", { name: productName }).click();
  await expect(page.getByRole("heading", { name: productName, level: 1 })).toBeVisible();
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1024) {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().right)).toBeLessThanOrEqual(0);
    }
    const dimensions = await page.evaluate(() => ({ viewport: document.documentElement.clientWidth, document: document.documentElement.scrollWidth }));
    expect(dimensions.document, `product detail horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) await page.screenshot({ path: path.join(tmpdir(), `library-product-detail-${width}.png`) });
  }

  await page.getByRole("button", { name: "Ajouter au panier" }).click();
  await expect(page.getByText("Produit ajouté au panier.")).toBeVisible();

  await page.goto("/cart");
  const quantity = page.getByLabel(/Quantité de E2E Cart/);
  await expect(quantity).toHaveText("1");
  await page.getByRole("button", { name: /Augmenter la quantité de E2E Cart/ }).click();
  await expect(quantity).toHaveText("2");
  await expect(page.getByText("Prix et total non calculés : tarif produit absent du catalogue.")).toBeVisible();

  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1024) {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().right)).toBeLessThanOrEqual(0);
    }
    await expect(page.getByRole("heading", { name: "Panier" })).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      scrollX: window.scrollX,
      sidebarRight: document.getElementById("primary-sidebar")?.getBoundingClientRect().right ?? 0,
    }));
    expect(dimensions.document, `cart horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    expect(dimensions.scrollX, `cart scroll offset at ${width}px`).toBe(0);
    if (width < 1024) expect(dimensions.sidebarRight, `mobile sidebar should be closed at ${width}px`).toBeLessThanOrEqual(0);
    if (width === 360 || width === 1440) await page.screenshot({ path: path.join(tmpdir(), `library-cart-${width}.png`) });
  }

  await page.getByRole("link", { name: "Vérifier la sélection" }).click();
  await expect(page.getByRole("heading", { name: "Vérification de la commande" })).toBeVisible();
  await expect(page.getByText("Quantité : 2")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Commande non finalisable" })).toBeVisible();
  await expect(page.locator("input, [name*=card i], [name*=payment i]")).toHaveCount(0);
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1024) {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().right)).toBeLessThanOrEqual(0);
    }
    await expect(page.getByRole("heading", { name: "Vérification de la commande" })).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      scrollX: window.scrollX,
      sidebarRight: document.getElementById("primary-sidebar")?.getBoundingClientRect().right ?? 0,
    }));
    expect(dimensions.document, `checkout horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    expect(dimensions.scrollX, `checkout scroll offset at ${width}px`).toBe(0);
    if (width < 1024) expect(dimensions.sidebarRight, `mobile sidebar should be closed at ${width}px`).toBeLessThanOrEqual(0);
    if (width === 360 || width === 1440) await page.screenshot({ path: path.join(tmpdir(), `library-checkout-${width}.png`) });
  }

  await page.goto("/cart");
  await page.getByRole("button", { name: /Retirer E2E Cart/ }).click();
  await expect(page.getByText("Votre panier est vide.")).toBeVisible();
  await page.getByRole("button", { name: "Menu du compte" }).click();
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/login/);
});
