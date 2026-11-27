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
const sections = ["HTML demo", "Inline data demo", "Data format demo", "AJAX demo", "Lazy loading demo", "Callback function data demo", "Interaction and events demo"];

test("Gull tree examples preserve local keyboard interactions responsively", async ({ page }) => {
  test.skip(!adminEmail || !adminPassword, "Local administrator credentials are not configured.");

  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(adminEmail);
  await page.getByLabel("Mot de passe").fill(adminPassword);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/auth/login"));
  await page.getByRole("button", { name: "Se connecter" }).click();
  expect((await loginResponse).status()).toBe(303);

  await page.goto("/uikits/tree");
  const content = page.locator("#main-content");
  for (const heading of sections) await expect(content.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  await expect(content.locator("article")).toHaveCount(7);
  await expect(content.getByText("Aucun fournisseur connecté; aucune requête n’est envoyée.", { exact: true })).toHaveCount(2);

  const tree = content.getByRole("list", { name: "Arborescence HTML" });
  const firstChild = tree.locator("[data-tree-node='child-1']");
  const secondChild = tree.locator("[data-tree-node='child-2']");
  await firstChild.focus();
  await firstChild.press("ArrowDown");
  await expect(secondChild).toHaveAttribute("aria-current", "true");
  await expect(content.getByText("Nœud sélectionné dans l’exemple HTML : Child node 2", { exact: true })).toBeVisible();
  await secondChild.press("Home");
  await expect(tree.locator("[data-tree-node='root']")).toHaveAttribute("aria-current", "true");

  await tree.getByRole("button", { name: "Réduire Root node" }).click();
  await expect(tree.locator("[data-tree-node^='child-']")).toHaveCount(0);
  await tree.getByRole("button", { name: "Développer Root node" }).click();
  await expect(tree.locator("[data-tree-node^='child-']")).toHaveCount(2);
  await content.getByRole("button", { name: "Sélectionner Child node 1" }).click();
  await expect(content.getByText("Nœud sélectionné dans l’exemple HTML : Child node 1", { exact: true })).toBeVisible();

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      mainLeft: document.querySelector("#main-content").getBoundingClientRect().left,
      mainRight: document.querySelector("#main-content").getBoundingClientRect().right,
    }));
    expect(dimensions.document, `tree page horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    expect(dimensions.mainLeft, `tree content is clipped on the left at ${width}px`).toBeGreaterThanOrEqual(0);
    expect(dimensions.mainRight, `tree content is clipped on the right at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(tmpdir(), `library-tree-${width}.png`), fullPage: true });
    }
  }

  const source = pathToFileURL(path.join(repoRoot, "TEMPLATE/gull/html/src/layout3/jsTree.html")).href;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(source, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "HTML demo", exact: true })).toBeVisible();
    await page.locator("#preloader").waitFor({ state: "hidden" });
    const sourceTheme = await readFile(path.join(repoRoot, "TEMPLATE/gull/html/src/assets/styles/css/themes/lite-purple.min.css"), "utf8");
    await page.addStyleTag({ content: sourceTheme.replace(/^@import[^;]+;\s*/gm, "") });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator(".main-content-wrap").screenshot({ path: path.join(tmpdir(), `gull-tree-${width}.png`) });
  }
});
