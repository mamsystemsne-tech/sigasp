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
let testInvoiceIds = [];

test.beforeEach(async () => {
  if (!adminEmail || !adminPassword) return;
  const admin = await prisma.user.findUnique({ where: { email: adminEmail.toLowerCase() }, select: { id: true, role: true, isActive: true } });
  if (!admin || admin.role !== "ADMIN" || !admin.isActive) throw new Error("The configured E2E account must be an active administrator.");

  const now = new Date();
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const fixture = [
    { hoursAgo: 26, amount: "40.00" }, { hoursAgo: 25.9, amount: "60.00" }, { hoursAgo: 25.8, amount: "50.00" },
    { hoursAgo: 2, amount: "100.00" }, { hoursAgo: 1.9, amount: "120.00" }, { hoursAgo: 1.8, amount: "80.00" },
  ];
  for (const [index, item] of fixture.entries()) {
    const createdAt = new Date(now.getTime() - item.hoursAgo * 60 * 60 * 1000);
    const invoice = await prisma.invoice.create({
      data: {
        ownerId: admin.id,
        number: `E2E-CANDLE-${stamp}-${index}`,
        client: "Playwright candlestick validation",
        amount: item.amount,
        status: "draft",
        issuedOn: new Date(Date.UTC(createdAt.getUTCFullYear(), createdAt.getUTCMonth(), createdAt.getUTCDate())),
        createdAt,
      },
      select: { id: true },
    });
    testInvoiceIds.push(invoice.id);
  }
});

test.afterEach(async () => {
  if (testInvoiceIds.length) {
    await prisma.invoice.deleteMany({ where: { id: { in: testInvoiceIds } } });
    testInvoiceIds = [];
  }
  await prisma.$disconnect();
});

test("authenticated invoice candlesticks stay readable without horizontal overflow at required widths", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Local administrator credentials are not configured.");

  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(adminEmail);
  await page.getByLabel("Mot de passe").fill(adminPassword);
  const loginResponsePromise = page.waitForResponse((response) => response.url().endsWith("/api/auth/login"));
  await page.getByRole("button", { name: "Se connecter" }).click();
  const loginResponse = await loginResponsePromise;
  expect(loginResponse.status()).toBe(303);
  const loginHeaders = await loginResponse.allHeaders();
  expect(loginHeaders.location).toMatch(/dashboard/);
  expect(loginHeaders["set-cookie"] ?? "").toContain("library_session=");
  await expect(page).toHaveURL(/dashboard/);

  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/charts/apex-candlestick");
    await expect(page.getByRole("heading", { name: "Graphiques en chandeliers" })).toBeVisible();
    await expect(page.getByText(/Montants des factures créées par jour/).first()).toBeVisible();
    await expect(page.locator("figure svg")).toBeVisible();
    await expect(page.getByRole("table", { name: /Montants des factures créées par jour/ })).toBeAttached();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      wideBoxes: [...document.querySelectorAll("body *")]
        .map((element) => ({ element, rect: element.getBoundingClientRect() }))
        .filter(({ element, rect }) => rect.width > document.documentElement.clientWidth + 1 && getComputedStyle(element).position !== "fixed")
        .slice(0, 12)
        .map(({ element, rect }) => ({
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === "string" ? element.className : "",
          width: Math.round(rect.width),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          minWidth: getComputedStyle(element).minWidth,
          parentClass: typeof element.parentElement?.className === "string" ? element.parentElement.className : "",
        })),
      overflowingElements: [...document.querySelectorAll("body *")]
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .slice(0, 20)
        .map((element) => ({
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === "string" ? element.className : "",
          clientWidth: element.clientWidth,
          scrollWidth: element.scrollWidth,
          rectWidth: Math.round(element.getBoundingClientRect().width),
          right: Math.round(element.getBoundingClientRect().right),
          overflowX: getComputedStyle(element).overflowX,
          parentClass: typeof element.parentElement?.className === "string" ? element.parentElement.className : "",
        })),
    }));
    expect(dimensions.document, `horizontal overflow at ${width}px: ${JSON.stringify(dimensions)}`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) {
      await page.screenshot({ path: path.join(tmpdir(), `library-apex-candlestick-${width}.png`) });
    }
  }

  await page.getByRole("button", { name: "Menu du compte" }).click();
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/login/);
});
