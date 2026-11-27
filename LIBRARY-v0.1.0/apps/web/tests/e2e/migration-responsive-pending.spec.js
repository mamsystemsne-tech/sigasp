import { expect, test } from "@playwright/test";
import dotenv from "dotenv";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
dotenv.config({ path: path.join(repoRoot, ".env"), quiet: true });

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const widths = [360, 390, 768, 1024, 1440, 1920];
const matrix = JSON.parse(await readFile(path.join(repoRoot, "docs/migration/route-matrix.json"), "utf8"));
const pendingRoutes = [...new Set(matrix.routes
  .filter((route) => route.status === "ui-structure-migrated-validation-pending")
  .map((route) => route.target_route)
  .filter((route) => !route.includes("[")))];

test("static UI routes awaiting validation load authenticated without overflow at six widths", async ({ page }) => {
  test.setTimeout(10 * 60 * 1000);
  test.skip(!adminEmail || !adminPassword, "Local administrator credentials are not configured.");

  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(adminEmail);
  await page.getByLabel("Mot de passe").fill(adminPassword);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/auth/login"));
  await page.getByRole("button", { name: "Se connecter" }).click();
  expect((await loginResponse).status()).toBe(303);

  const failures = [];
  for (const route of pendingRoutes) {
    const response = await page.goto(route);
    if (!response || response.status() !== 200) {
      failures.push(`${route}: HTTP ${response?.status() ?? "navigation failed"}`);
      continue;
    }
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
      }));
      if (dimensions.document > dimensions.viewport) failures.push(`${route}: overflow ${dimensions.document}px at ${width}px`);
    }
  }

  await page.goto("/uikits/progress");
  const targetBars = page.getByRole("progressbar");
  expect(await targetBars.count()).toBe(49);
  const progressPanels = page.locator("main main section");
  const simpleBars = progressPanels.nth(0).getByRole("progressbar");
  expect(await simpleBars.nth(0).getAttribute("aria-valuenow")).toBe("0");
  expect(await simpleBars.nth(0).evaluate((element) => element.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
  expect((await simpleBars.nth(0).innerText()).trim()).toBe("");
  expect((await progressPanels.nth(1).getByRole("progressbar").nth(0).innerText()).trim()).toBe("25%");
  expect(await progressPanels.nth(4).getByRole("group").count()).toBe(5);
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("heading", { name: "Barres de progression" })).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
    await page.locator("main main").screenshot({ path: path.join(tmpdir(), `library-progress-${width}.png`) });
  }

  const source = pathToFileURL(path.join(repoRoot, "TEMPLATE/gull/html/src/progressbar.html")).href;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(source, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Progress Bar", exact: true })).toBeVisible();
    expect(await page.getByRole("progressbar").count()).toBe(49);
    await page.locator(".main-content-wrap").screenshot({ path: path.join(tmpdir(), `gull-progress-${width}.png`) });
  }

  await page.goto("/uikits/typography");
  const typographyContent = page.locator("main main");
  for (const section of ["Headings", "General", "Text", "Link", "Divider"]) {
    await expect(typographyContent.getByRole("heading", { name: section, exact: true })).toBeVisible();
  }
  await expect(typographyContent.getByText("h6. Heading 6", { exact: true })).toHaveCount(2);
  expect(await typographyContent.getByRole("link", { name: "Example Text", exact: true }).first().evaluate((element) => getComputedStyle(element).color)).toBe("rgb(102, 51, 153)");
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1024) {
      await expect(page.getByRole("button", { name: "Ouvrir le menu", exact: true })).toHaveAttribute("aria-expanded", "false");
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().right))
        .toBeLessThanOrEqual(0);
    } else {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().left))
        .toBe(0);
    }
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, `typography horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(tmpdir(), `library-typography-${width}.png`), fullPage: true });
    }
  }

  const typographySource = pathToFileURL(path.join(repoRoot, "TEMPLATE/gull/html/src/typography.html")).href;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(typographySource, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "h6. Heading 6", exact: true })).toHaveCount(2);
    for (const section of ["Headings", "General", "Text", "Link", "Divider"]) {
      await expect(page.getByRole("heading", { name: section, exact: true })).toBeVisible();
    }
    await page.locator(".main-content-wrap").screenshot({ path: path.join(tmpdir(), `gull-typography-${width}.png`) });
  }

  await page.goto("/uikits/colors");
  const colorContent = page.locator("main main");
  for (const section of ["Colors", "Link Colors", "Background Colors", "Couleurs sémantiques", "Nuances Gull"]) {
    await expect(colorContent.getByRole("heading", { name: section, exact: true })).toBeVisible();
  }
  for (const name of ["primary", "secondary", "success", "danger", "warning", "info", "light", "dark", "muted", "white"]) {
    await expect(colorContent.locator("[aria-label='Exemples de couleurs de texte Bootstrap']").getByText(`.text-${name}`, { exact: true })).toBeVisible();
    await expect(colorContent.getByRole("link", { name: `${name[0].toUpperCase()}${name.slice(1)} link`, exact: true })).toBeVisible();
  }
  expect(await colorContent.locator("[aria-label='Exemples de couleurs de texte Bootstrap']").getByText(".text-primary", { exact: true }).evaluate((element) => getComputedStyle(element).color)).toBe("rgb(102, 51, 153)");
  expect(await colorContent.locator("[aria-label='Exemples de couleurs de fond'] > div").first().evaluate((element) => getComputedStyle(element).backgroundColor)).toBe("rgb(102, 51, 153)");
  expect(await colorContent.locator("[aria-label='Exemples de couleurs de fond'] > div").count()).toBe(9);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1024) {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().right))
        .toBeLessThanOrEqual(0);
    } else {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().left))
        .toBe(0);
    }
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, `colors horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(tmpdir(), `library-colors-${width}.png`), fullPage: true });
    }
  }
  const colorsSource = pathToFileURL(path.join(repoRoot, "TEMPLATE/gull/html/src/b4.colors.html")).href;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(colorsSource, { waitUntil: "domcontentloaded" });
    for (const section of ["Colors", "Link Colors", "Background Colors"]) {
      await expect(page.getByRole("heading", { name: section, exact: true })).toBeVisible();
    }
    await page.locator("#preloader").waitFor({ state: "hidden" });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.locator(".ul-b4-colors__display p").count()).toBe(20);
    expect(await page.locator(".ul-b4-colors__display a").count()).toBe(10);
    expect(await page.locator(".ul-b4-colors__display > div[class*='bg-']").count()).toBe(9);
    await page.locator(".ul-b4-colors").screenshot({ path: path.join(tmpdir(), `gull-colors-${width}.png`) });
  }

  await page.goto("/uikits/display");
  const displayContent = page.locator("main main");
  for (const heading of ["Display Features", "How it works", "Examples", "Hiding elements", "Display In Print"]) {
    await expect(displayContent.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }
  expect(await displayContent.locator("table tbody tr").count()).toBe(12);
  expect(await displayContent.locator("ul[aria-label='Bootstrap print display utilities'] li").count()).toBe(9);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1024) {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().right))
        .toBeLessThanOrEqual(0);
    } else {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().left))
        .toBe(0);
    }
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, `display horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(tmpdir(), `library-display-${width}.png`), fullPage: true });
    }
  }
  const displaySource = pathToFileURL(path.join(repoRoot, "TEMPLATE/gull/html/src/b4.display.html")).href;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(displaySource, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Display", level: 5, exact: true })).toBeVisible();
    expect(await page.locator(".ul-b4-display__table tbody tr").count()).toBe(12);
    expect(await page.locator(".ul-display__print li").count()).toBe(9);
    await page.locator("#preloader").waitFor({ state: "hidden" });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator(".ul-b4-colors").screenshot({ path: path.join(tmpdir(), `gull-display-${width}.png`) });
  }

  await page.goto("/uikits/flex");
  const flexContent = page.locator("main main");
  for (const heading of ["Flex", "Flex Features", "Enable flex behaviors", "Flex containers", "Responsive flex utilities", "Direction", "Responsive direction utilities", "Print utility examples"]) {
    await expect(flexContent.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }
  expect(await flexContent.locator("[aria-label='Responsive flex display utilities'] li").count()).toBe(10);
  expect(await flexContent.locator("[aria-label='Responsive flex direction utilities'] li").count()).toBe(20);
  expect(await flexContent.locator("[aria-label='Print and flex display utilities'] li").count()).toBe(3);
  expect(await flexContent.locator("[aria-label$='flex items']").count()).toBe(4);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1024) {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().right))
        .toBeLessThanOrEqual(0);
    } else {
      await expect.poll(() => page.locator("#primary-sidebar").evaluate((element) => element.getBoundingClientRect().left))
        .toBe(0);
    }
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, `flex horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(tmpdir(), `library-flex-${width}.png`), fullPage: true });
    }
  }
  const flexSource = pathToFileURL(path.join(repoRoot, "TEMPLATE/gull/html/src/b4.flex.html")).href;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(flexSource, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Flex", level: 5, exact: true })).toBeVisible();
    expect(await page.locator(".ul-display__print li").count()).toBe(30);
    await page.locator("#preloader").waitFor({ state: "hidden" });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator(".ul-b4-colors").screenshot({ path: path.join(tmpdir(), `gull-flex-${width}.png`) });
  }

  await page.goto("/uikits/progress");
  await page.getByRole("button", { name: "Menu du compte" }).click();
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/login/);
  expect(failures, failures.join("\n")).toEqual([]);
});
