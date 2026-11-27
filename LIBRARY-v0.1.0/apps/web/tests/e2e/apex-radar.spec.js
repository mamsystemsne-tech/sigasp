import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
dotenv.config({ path: path.join(repoRoot, ".env"), quiet: true });

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const prisma = new PrismaClient();
let fixtureIds = [];

test.beforeEach(async () => {
  if (!adminEmail || !adminPassword) return;
  const admin = await prisma.user.findUnique({
    where: { email: adminEmail.toLowerCase() },
    select: { id: true, role: true, isActive: true },
  });
  if (!admin || admin.role !== "ADMIN" || !admin.isActive) {
    throw new Error("The configured E2E account must be an active administrator.");
  }
  const year = new Date().getUTCFullYear();
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const fixtures = [
    { status: "paid", quarter: 0, amount: "100.00" },
    { status: "pending", quarter: 1, amount: "80.00" },
    { status: "draft", quarter: 2, amount: "60.00" },
    { status: "void", quarter: 3, amount: "40.00" },
  ];
  for (const [index, fixture] of fixtures.entries()) {
    const issuedOn = new Date(Date.UTC(year, fixture.quarter * 3, 15));
    const invoice = await prisma.invoice.create({
      data: {
        ownerId: admin.id,
        number: `E2E-RADAR-${stamp}-${index}`,
        client: "Playwright radar validation",
        amount: fixture.amount,
        status: fixture.status,
        issuedOn,
      },
      select: { id: true },
    });
    fixtureIds.push(invoice.id);
  }
});

test.afterEach(async () => {
  if (fixtureIds.length) {
    await prisma.invoice.deleteMany({ where: { id: { in: fixtureIds } } });
    fixtureIds = [];
  }
  await prisma.$disconnect();
});

test("all three authenticated Gull radar panels use actual invoice data at six widths", async ({ page }) => {
  test.setTimeout(120_000);
  test.skip(!adminEmail || !adminPassword, "Local administrator credentials are not configured.");

  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(adminEmail);
  await page.getByLabel("Mot de passe").fill(adminPassword);
  const loginPromise = page.waitForResponse((response) => response.url().endsWith("/api/auth/login"));
  await page.getByRole("button", { name: "Se connecter" }).click();
  expect((await loginPromise).status()).toBe(303);

  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/charts/apex-radar");
    await expect(page.getByRole("heading", { name: /ApexCharts.*Radar/ })).toBeVisible();
    for (const panel of ["Basic Radar Chart", "Radar – Multiple Series", "Radar with Polygon-fill"]) {
      await expect(page.getByRole("heading", { name: panel })).toBeVisible();
    }
    await expect(page.getByRole("table", { name: /^Factures par statut en/ })).toBeAttached();
    await expect(page.getByRole("table", { name: /^Factures par statut et trimestre/ })).toBeAttached();
    await expect(page.getByRole("table", { name: /^Montants payes par trimestre/ })).toBeAttached();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, `radar horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) {
      const targetPanels = page.locator("main div.grid").filter({ has: page.locator('section[aria-labelledby="apex-radar-chart-1"]') }).first();
      await targetPanels.screenshot({ path: path.join(tmpdir(), `library-apex-radar-${width}.png`) });
    }
  }

  const gullSource = pathToFileURL(path.join(repoRoot, "TEMPLATE/gull/html/src/charts.apexRadarCharts.html")).href;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(gullSource, { waitUntil: "domcontentloaded" });
    for (const chartId of ["basicRadar", "radarMultiSeries", "radarwithPolygonFill"]) {
      await expect(page.locator(`#${chartId} svg`).first()).toBeVisible();
    }
    const sourcePanels = page.locator("#basicRadar").locator("xpath=ancestor::div[contains(concat(' ',normalize-space(@class),' '),' row ')][1]");
    await sourcePanels.screenshot({ path: path.join(tmpdir(), `gull-apex-radar-${width}.png`) });
  }

  await page.goto("/charts/apex-radar");
  await page.getByRole("button", { name: "Menu du compte" }).click();
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/login/);
});
