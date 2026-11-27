import { expect, test } from "@playwright/test";
import dotenv from "dotenv";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
dotenv.config({ path: path.join(repoRoot, ".env"), quiet: true });

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const widths = [360, 390, 768, 1024, 1440, 1920];

test("Gull board layout renders safe empty columns responsively", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Local administrator credentials are not configured.");

  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(adminEmail);
  await page.getByLabel("Mot de passe").fill(adminPassword);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/auth/login"));
  await page.getByRole("button", { name: "Se connecter" }).click();
  expect((await loginResponse).status()).toBe(303);

  await page.goto("/uikits/board");
  const content = page.locator("#main-content");
  const columns = content.locator("section[aria-label='Colonnes du tableau'] > section");
  await expect(columns).toHaveCount(4);
  for (const name of ["Review", "Feedback", "To Do"]) {
    const column = columns.filter({ has: page.getByRole("heading", { name, exact: true }) });
    await expect(column).toHaveCount(name === "Review" ? 2 : 1);
    await expect(column.getByText("Aucun élément disponible", { exact: true })).toHaveCount(name === "Review" ? 2 : 1);
    await expect(column.getByRole("link")).toHaveCount(0);
  }
  await expect(content.getByText("Privacy.file", { exact: true })).toHaveCount(0);

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      mainLeft: document.querySelector("#main-content").getBoundingClientRect().left,
      mainRight: document.querySelector("#main-content").getBoundingClientRect().right,
    }));
    expect(dimensions.document, `board horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    expect(dimensions.mainLeft, `board main content is clipped on the left at ${width}px`).toBeGreaterThanOrEqual(0);
    expect(dimensions.mainRight, `board main content is clipped on the right at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(tmpdir(), `library-board-${width}.png`), fullPage: true });
    }
  }

  const source = pathToFileURL(path.join(repoRoot, "TEMPLATE/gull/html/src/layout3/board.html")).href;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(source, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "Board Page", exact: true })).toBeVisible();
    await page.locator("#preloader").waitFor({ state: "hidden" });
    const sourceTheme = await readFile(path.join(repoRoot, "TEMPLATE/gull/html/src/assets/styles/css/themes/lite-purple.min.css"), "utf8");
    await page.addStyleTag({ content: sourceTheme.replace(/^@import[^;]+;\s*/gm, "") });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator(".main-content-wrap").screenshot({ path: path.join(tmpdir(), `gull-board-${width}.png`) });
  }
});
