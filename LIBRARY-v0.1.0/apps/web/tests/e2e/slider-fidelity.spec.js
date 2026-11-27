import { expect, test } from "@playwright/test";
import dotenv from "dotenv";
import path from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
dotenv.config({ path: path.join(repoRoot, ".env"), quiet: true });

const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const widths = [360, 390, 768, 1024, 1440, 1920];

test("Gull slider examples are interactive, keyboard-accessible and responsive", async ({ page }) => {
  test.setTimeout(60_000);
  test.skip(!adminEmail || !adminPassword, "Local administrator credentials are not configured.");

  await page.goto("/login");
  await page.getByLabel("Adresse e-mail").fill(adminEmail);
  await page.getByLabel("Mot de passe").fill(adminPassword);
  const loginResponse = page.waitForResponse((response) => response.url().endsWith("/api/auth/login"));
  await page.getByRole("button", { name: "Se connecter" }).click();
  expect((await loginResponse).status()).toBe(303);

  await page.goto("/uikits/sliders");
  const content = page.locator("main main");
  for (const heading of ["Slider Values", "Slider Behaviour", "Scale / Pips", "Slider Colors - Handles", "Slider Sizing", "Vertical Sliders"]) {
    await expect(content.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }

  const firstRange = content.getByRole("slider", { name: "Valeur entre 2 000 et 10 000" });
  await firstRange.focus();
  await firstRange.press("ArrowRight");
  await expect(firstRange).toHaveValue("4001");

  const pair = content.getByRole("group", { name: "Intervalle à deux poignées" });
  await pair.getByRole("slider", { name: "Minimum de la plage" }).press("ArrowRight");
  await expect(pair.locator("output").first()).toHaveText("4001 – 8000");

  const fourHandles = content.getByRole("group", { name: "Quatre poignées ordonnées" });
  await fourHandles.getByRole("slider", { name: "Poignée 2" }).press("ArrowRight");
  await expect(fourHandles.locator("output").first()).toHaveText("20 · 41 · 60 · 80");

  const nonlinear = content.getByRole("slider", { name: "Échelle non linéaire : 2 000 à 10 000" });
  await expect(nonlinear).toHaveAttribute("aria-valuetext", "4 000");
  await nonlinear.press("ArrowRight");
  await expect(nonlinear).toHaveAttribute("aria-valuetext", "4 100");
  const pips = content.getByRole("heading", { name: "Scale / Pips", exact: true }).locator("xpath=ancestor::section[1]");
  await expect(pips.locator("datalist")).toHaveCount(8);
  const colorSection = content.getByRole("heading", { name: "Slider Colors - Handles", exact: true }).locator("xpath=ancestor::section[1]");
  await expect(colorSection.getByRole("group")).toHaveCount(6);
  await expect(colorSection.getByRole("group", { name: "Primary" }).getByRole("slider")).toHaveCount(2);
  await expect(content.locator("section[aria-label='Poignée standard'] input[type='range']")).toHaveCount(5);
  await expect(content.locator("section[aria-label='Cercle plein'] input[type='range']")).toHaveCount(5);
  await expect(content.locator("section[aria-label='Carré plein'] input[type='range']")).toHaveCount(5);
  await expect(content.locator(".library-range-vertical")).toHaveCount(20);
  const customColor = content.getByRole("group", { name: "Custom" }).getByRole("slider").first();
  await expect(customColor).toHaveAttribute("style", /--range-color:\s*#3FB8AF/);
  const verticalPrimary = content.getByRole("slider", { name: "Primary" });
  await verticalPrimary.press("ArrowUp");
  await expect(verticalPrimary).toHaveValue("11");

  const hoverRange = content.getByRole("slider", { name: "Valeur avec lecture au survol" });
  const hoverBounds = await hoverRange.boundingBox();
  await hoverRange.hover({ position: { x: 2, y: hoverBounds.height / 2 } });
  await expect(hoverRange.locator("xpath=..").locator("output")).toHaveText("0");
  await hoverRange.hover({ position: { x: hoverBounds.width - 2, y: hoverBounds.height / 2 } });
  await expect(hoverRange.locator("xpath=..").locator("output")).toHaveText("100");

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
    }));
    expect(dimensions.document, `slider page horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    if (width === 360 || width === 1440) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(tmpdir(), `library-sliders-${width}.png`), fullPage: true });
    }
  }

  const source = pathToFileURL(path.join(repoRoot, "TEMPLATE/gull/html/src/nouislider.html")).href;
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(source, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: "No ui SLider", exact: true })).toBeVisible();
    await page.locator("#preloader").waitFor({ state: "hidden" });
    expect(await page.locator(".noUi-target").count()).toBeGreaterThanOrEqual(40);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator(".main-content-wrap").screenshot({
      path: path.join(tmpdir(), `gull-sliders-${width}.png`),
      animations: "disabled",
    });
  }
});
