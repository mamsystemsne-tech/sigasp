import { expect, test } from "@playwright/test";
import { randomBytes } from "node:crypto";

async function expectTextContrast(page, selectors) {
  const {
    results,
    skipped,
    candidates,
    invisible,
    textNodes,
    renderedTextNodes,
    skipReasons,
  } = await page.evaluate((textSelectors) => {
    const colorChannels = (value) => {
      const channels = value.match(/[\d.]+/g)?.map(Number) || [];
      return channels.length >= 3
        ? [channels[0], channels[1], channels[2], channels[3] ?? 1]
        : null;
    };
    const luminance = ([red, green, blue]) => {
      const linear = [red, green, blue].map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    };
    const composite = (foreground, background) => [0, 1, 2].map((channel) => (
      foreground[channel] * foreground[3]
      + background[channel] * (1 - foreground[3])
    ));
    const contrastRatio = (foreground, background) => {
      const first = luminance(foreground);
      const second = luminance(background);
      return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
    };
    const describeElement = (element) => (
      `${element.localName}${element.id ? `#${element.id}` : ""}${
        [...element.classList].map((name) => `.${name}`).join("")
      }`
    );
    const isVisible = (element) => {
      if (!element.getClientRects().length) return false;
      for (let node = element; node; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === "none"
          || style.visibility === "hidden"
          || Number(style.opacity) === 0) return false;
      }
      return true;
    };
    const getBackground = (element, skipUnmeasurable) => {
      let background = [255, 255, 255];
      let hasBackgroundImage = false;
      let hasTranslucentGroup = false;
      const ancestors = [];
      for (let node = element; node; node = node.parentElement) ancestors.unshift(node);
      for (const node of ancestors) {
        const style = getComputedStyle(node);
        if (Number(style.opacity) !== 1) hasTranslucentGroup = true;
        if (style.backgroundImage !== "none") hasBackgroundImage = true;
        const layer = colorChannels(style.backgroundColor);
        if (layer) {
          background = composite(layer, background);
          if (layer[3] === 1 && style.backgroundImage === "none") {
            hasBackgroundImage = false;
          }
        }
      }
      if (skipUnmeasurable && (hasBackgroundImage || hasTranslucentGroup)) {
        return {
          background: null,
          reason: `${describeElement(element)} has an image or translucent ancestor`,
        };
      }
      return { background };
    };

    const inspectAllText = textSelectors === null;
    let candidates = [];
    let textNodeCount = 0;
    let renderedTextNodeCount = 0;
    if (inspectAllText) {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        textNodeCount += 1;
        const element = node.parentElement;
        if (!element || !node.textContent.trim()
          || ["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(element.tagName)) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        if (!range.getClientRects().length) continue;
        renderedTextNodeCount += 1;
        if (element.closest("button:disabled, [aria-disabled='true']")) continue;
        candidates.push({ element, pseudo: null, selector: describeElement(element) });
      }

      const controls = document.querySelectorAll(
        "input:not([type='hidden']):not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit']):not([type='reset']):not([type='file']):not([type='range']), textarea, select",
      );
      for (const element of controls) {
        if (!element.disabled && isVisible(element)) {
          candidates.push({ element, pseudo: null, selector: describeElement(element) });
        }
      }

      const placeholders = document.querySelectorAll("input[placeholder], textarea[placeholder]");
      for (const element of placeholders) {
        if (!element.disabled && isVisible(element)) {
          candidates.push({
            element,
            pseudo: "::placeholder",
            selector: `${describeElement(element)}::placeholder`,
          });
        }
      }
    } else {
      candidates = textSelectors.flatMap((entry) => {
        const { selector, pseudo = null } = typeof entry === "string"
          ? { selector: entry }
          : entry;
        return [...document.querySelectorAll(selector)]
          .filter(isVisible)
          .map((element) => ({ element, pseudo, selector: `${selector}${pseudo || ""}` }));
      });
    }

    const results = [];
    let skippedCount = 0;
    let invisibleCount = 0;
    const skipReasons = [];
    for (const { element, pseudo, selector } of candidates) {
      if (!isVisible(element)) {
        invisibleCount += 1;
        continue;
      }
      const { background, reason } = getBackground(element, inspectAllText);
      const foreground = colorChannels(getComputedStyle(element, pseudo).color);
      if (!background || !foreground) {
        skippedCount += 1;
        if (reason) skipReasons.push(reason);
        continue;
      }
      const renderedForeground = foreground[3] < 1
        ? composite(foreground, background)
        : foreground.slice(0, 3);
      const ratio = contrastRatio(renderedForeground, background);
      const style = getComputedStyle(element, pseudo);
      const fontSize = Number.parseFloat(style.fontSize);
      const fontWeight = Number.parseInt(style.fontWeight, 10) || 400;
      const threshold = inspectAllText
        && (fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700))
        ? 3
        : 4.5;
      results.push({ selector, ratio, threshold, foreground: renderedForeground, background });
    }
    return {
      results,
      skipped: skippedCount,
      candidates: candidates.length,
      invisible: invisibleCount,
      textNodes: textNodeCount,
      renderedTextNodes: renderedTextNodeCount,
      skipReasons,
    };
  }, selectors);

  if (selectors === null) {
    expect(results.length, JSON.stringify({
      skipped,
      candidates,
      invisible,
      textNodes,
      renderedTextNodes,
      skipReasons,
    }))
      .toBeGreaterThan(0);
  }
  expect(results.filter((result) => result.ratio < result.threshold)).toEqual([]);
  return { results, skipped };
}

async function expectFocusIndicator(page, surfaceSelector) {
  const indicator = await page.evaluate((selector) => {
    const activeElement = document.activeElement;
    let color = null;
    const activeStyle = getComputedStyle(activeElement);
    if (activeStyle.outlineStyle !== "none"
      && Number.parseFloat(activeStyle.outlineWidth) > 0) {
      color = activeStyle.outlineColor;
    } else {
      for (let element = activeElement; element; element = element.parentElement) {
        const style = getComputedStyle(element);
        if (!element.matches(":focus-within") || style.boxShadow === "none") continue;
        color = style.boxShadow.match(/rgba?\([^)]*\)/)?.[0] || null;
        if (color) break;
      }
    }

    const surface = document.querySelector(selector);
    const background = surface ? getComputedStyle(surface).backgroundColor : null;
    const channels = (value) => value.match(/[\d.]+/g).slice(0, 3).map(Number);
    const luminance = (value) => channels(value).map((channel) => {
      const normalized = channel / 255;
      return normalized <= 0.04045
        ? normalized / 12.92
        : ((normalized + 0.055) / 1.055) ** 2.4;
    }).reduce((sum, channel, index) => (
      sum + channel * [0.2126, 0.7152, 0.0722][index]
    ), 0);
    const ratio = color && background
      ? (Math.max(luminance(color), luminance(background)) + 0.05)
        / (Math.min(luminance(color), luminance(background)) + 0.05)
      : null;

    return { color, background, ratio };
  }, surfaceSelector);

  expect(indicator.color, JSON.stringify(indicator)).not.toBeNull();
  expect(indicator.ratio, JSON.stringify(indicator)).toBeGreaterThanOrEqual(3);
}

function getCspNonce(policy) {
  const match = policy.match(/'nonce-([^']+)'/);
  if (!match) {
    throw new Error("La CSP ne contient pas de nonce.");
  }
  return match[1];
}

async function trackCspViolations(page) {
  const violations = [];
  await page.exposeFunction("__sigaspReportCspViolation", (violation) => {
    violations.push(violation);
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      window.__sigaspReportCspViolation({
        directive: event.violatedDirective,
        blocked: event.blockedURI,
        sample: event.sample,
        source: event.sourceFile,
        line: event.lineNumber,
        target: event.target?.outerHTML?.slice(0, 240) || "",
      });
    });
  });
  page.on("console", (message) => {
    if (message.type() === "error" && message.text().includes("Content Security Policy")) {
      violations.push({ message: message.text() });
    }
  });
  return violations;
}

async function signIn(page, email = "agent@example.test") {
  const documentResponse = await page.goto("/");
  const responseHeaders = documentResponse.headers();
  const csp = responseHeaders["content-security-policy"];
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self' 'nonce-");
  expect(csp).toContain("'strict-dynamic'");
  expect(csp).toContain("style-src 'self' 'nonce-");
  expect(csp).toContain("connect-src 'self' http://127.0.0.1:3100");
  expect(csp).toContain("base-uri 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).not.toContain("'unsafe-inline'");
  expect(csp).not.toContain("'unsafe-eval'");
  const nonce = getCspNonce(csp);
  expect(await page.locator("script").evaluateAll(
    (scripts, expectedNonce) => scripts.some((script) => script.nonce === expectedNonce),
    nonce,
  )).toBe(true);
  expect(responseHeaders["x-nextjs-prerender"]).toBeUndefined();
  expect(responseHeaders["cache-control"] || "").not.toContain("s-maxage=");
  expect(responseHeaders["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(responseHeaders["x-content-type-options"]).toBe("nosniff");
  expect(responseHeaders["x-frame-options"]).toBe("DENY");
  expect(responseHeaders["permissions-policy"]).toContain("camera=()");
  const reloadedResponse = await page.reload();
  expect(getCspNonce(reloadedResponse.headers()["content-security-policy"])).not.toBe(nonce);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  await expect(page.getByRole("heading", { name: "Authentification", level: 2 })).toBeVisible();
  await page.keyboard.press("Tab");
  await expectFocusIndicator(page, "body");
  await expectTextContrast(page, null);
  await expectTextContrast(page, [
    ".page-heading",
    ".page-lede",
    ".surface-card-title",
    ".field",
    ".button--primary",
    ".button--secondary",
  ]);
  await page.setViewportSize({ width: 320, height: 900 });
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);
  await page.setViewportSize({ width: 1440, height: 1000 });
  const tenantField = page.getByRole("textbox", { name: "Code organisation", exact: true });
  const emailField = page.getByRole("textbox", { name: "Adresse e-mail", exact: true });
  const passwordField = page.locator("#password");
  await expect(tenantField).toHaveAttribute("required", "");
  await expect(emailField).toHaveAttribute("required", "");
  await expect(passwordField).toHaveAccessibleName("Mot de passe");
  await expect(passwordField).toHaveAttribute("required", "");
  await tenantField.fill("SIGASP-DEV");
  await emailField.fill(email);
  await passwordField.fill("mock-password-for-e2e");
  const loginResponse = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/auth/login")
  ));
  await page.getByRole("button", { name: "Se connecter" }).click();
  const response = await loginResponse;
  if (!response.ok()) {
    throw new Error(`Login E2E HTTP ${response.status()}: ${await response.text()}`);
  }
}

test("enregistre une réception idempotente et garde la session volatile", async ({ page }) => {
  const cspViolations = await trackCspViolations(page);
  let submittedReceipt;
  page.on("request", (request) => {
    if (request.method() === "POST"
      && request.url().endsWith("/procurement/orders/33333333-3333-4333-8333-333333333333/receipts")) {
      submittedReceipt = request.postDataJSON();
    }
  });

  await signIn(page);
  await expect(page.getByRole("heading", { name: "Réceptions de commandes" })).toBeVisible();
  await expectTextContrast(page, null);
  await expectTextContrast(page, [
    ".status-badge",
    ".button--primary",
    ".button--secondary",
    ".button--quiet",
  ]);

  const accountTrigger = page.getByRole("button", { name: "Menu du compte" });
  await accountTrigger.click();
  await expectTextContrast(page, [
    ".gull-account-popover .gull-popover-heading",
    ".gull-account-popover .gull-account-summary span",
    ".gull-account-popover .gull-disabled-setting",
  ]);
  await page.getByRole("button", { name: "Se déconnecter" }).focus();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Se déconnecter" })).toHaveCount(0);
  await expect(accountTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(accountTrigger).toBeFocused();

  const searchTrigger = page.getByRole("button", { name: "Ouvrir la recherche" });
  await searchTrigger.click();
  const searchDialog = page.getByRole("dialog", { name: "Recherche dans SIGASP" });
  await expect(searchDialog).toBeVisible();
  await expectTextContrast(page, [
    ".gull-sidebar-brand small",
    ".gull-nav-heading",
    ".gull-nav-link",
    ".gull-sidebar-footer p",
    ".gull-page-context p",
    ".gull-account-copy small",
    ".gull-search-label",
    ".gull-search-footer",
    { selector: ".gull-search-field input", pseudo: "::placeholder" },
  ]);
  const searchInput = searchDialog.getByRole("textbox", { name: "Rechercher une page" });
  await expect(searchInput).toBeFocused();
  await expectFocusIndicator(page, ".gull-search-dialog");
  await page.keyboard.press("Shift+Tab");
  await expect(searchDialog.getByRole("link", { name: "Clés API" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(searchInput).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(searchDialog).toHaveCount(0);
  await expect(searchTrigger).toBeFocused();

  await page.getByRole("button", { name: "Activer la navigation horizontale" }).click();
  await expect(page.getByRole("navigation", { name: "Navigation principale" })).toBeVisible();
  await page.getByRole("button", { name: "Revenir à la navigation latérale" }).click();
  await page.getByRole("button", { name: "Activer la navigation compacte" }).click();
  await expect(page.getByRole("navigation", { name: "Pages : Opérations" })).toBeVisible();
  await page.getByRole("button", { name: "Revenir à la navigation classique" }).click();
  await page.getByRole("button", { name: "Passer en direction droite à gauche" }).click();
  await expect(page.locator(".gull-shell")).toHaveAttribute("dir", "rtl");
  await page.getByRole("button", { name: "Passer en direction gauche à droite" }).click();
  await expect(page.locator(".gull-shell")).toHaveAttribute("dir", "ltr");

  await page.getByRole("button", { name: "Consulter la commande BC-2026-001" }).click();
  await expect(page.getByRole("heading", { name: "Détail de la commande" })).toBeVisible();
  await expectTextContrast(page, null);
  await expectTextContrast(page, [{
    selector: '.receipt-line input[placeholder="0"]',
    pseudo: "::placeholder",
  }]);

  await page.getByLabel("Référence de réception").fill("REC-E2E-001");
  await page.getByLabel("Date de réception").fill("2026-11-25");
  await page.getByLabel("Quantité reçue · ligne 1").fill("1");
  await page.getByLabel("Emplacement physique").selectOption("66666666-6666-4666-8666-666666666666");
  await page.getByLabel("Je confirme les quantités, emplacements et lots saisis.").check();
  await page.getByRole("button", { name: "Enregistrer la réception" }).click();

  const receiptNotice = page.getByRole("status").filter({ has: page.getByText("REC-E2E-001") });
  await expect(receiptNotice).toBeVisible();
  await expect(receiptNotice).not.toHaveAttribute("aria-live");
  await expectTextContrast(page, null);
  expect(submittedReceipt).toMatchObject({
    receiptNumber: "REC-E2E-001",
    receivedOn: "2026-11-25",
    notes: "",
    lines: [{
      purchaseOrderLineId: "44444444-4444-4444-8444-444444444444",
      quantityReceived: "1",
      locationId: "66666666-6666-4666-8666-666666666666",
    }],
  });
  expect(submittedReceipt.idempotencyKey).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  );
  expect(await page.evaluate(() => ({
    localStorage: Object.keys(window.localStorage),
    sessionStorage: Object.keys(window.sessionStorage),
  }))).toEqual({ localStorage: [], sessionStorage: [] });

  await page.setViewportSize({ width: 320, height: 900 });
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);
  const navigationTrigger = page.getByRole("button", { name: "Ouvrir la navigation" });
  await navigationTrigger.click();
  const navigationDialog = page.getByRole("dialog", { name: "SIGASP" });
  await expect(navigationDialog).toBeVisible();
  const navigationLink = navigationDialog.getByRole("link", { name: "SIGASP, accueil" });
  await page.keyboard.press("Shift+Tab");
  await expect(navigationLink).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(navigationDialog.getByRole("link", { name: "Clés API" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(navigationLink).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(navigationDialog).toHaveCount(0);
  await expect(navigationTrigger).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);

  await page.reload();
  await expect(page.getByRole("heading", { name: "Connectez-vous à SIGASP" })).toBeVisible();
  expect(cspViolations, JSON.stringify(cspViolations)).toEqual([]);
});

test("permet d’enregistrer une réception depuis la navigation mobile sans débordement", async ({ page }) => {
  const submittedReceipts = [];
  page.on("request", (request) => {
    if (request.method() === "POST"
      && request.url().endsWith("/api/v1/procurement/orders/33333333-3333-4333-8333-333333333333/receipts")) {
      submittedReceipts.push(request.postDataJSON());
    }
  });

  await signIn(page);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByRole("button", { name: "Ouvrir la navigation" }).click();
  const navigationDialog = page.getByRole("dialog", { name: "SIGASP" });
  await navigationDialog.getByRole("link", {
    name: "Réceptions de commandes",
    exact: true,
  }).click();
  await expect(page.getByRole("heading", { name: "Réceptions de commandes" })).toBeVisible();
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);

  const orderResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/procurement/orders/33333333-3333-4333-8333-333333333333")
  ));
  await page.getByRole("button", { name: "Consulter la commande BC-2026-001" }).click();
  expect((await orderResponsePromise).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Détail de la commande" })).toBeVisible();
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);

  await page.getByLabel("Référence de réception").fill("REC-MOBILE-001");
  await page.getByLabel("Date de réception").fill("2026-11-25");
  await page.getByLabel("Quantité reçue · ligne 1").fill("1");
  await page.getByLabel("Emplacement physique").selectOption("66666666-6666-4666-8666-666666666666");
  await page.getByLabel("Je confirme les quantités, emplacements et lots saisis.").check();

  const receiptResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/procurement/orders/33333333-3333-4333-8333-333333333333/receipts")
  ));
  await page.getByRole("button", { name: "Enregistrer la réception" }).click();
  const receiptResponse = await receiptResponsePromise;
  expect(receiptResponse.status()).toBe(201);
  await expect(page.getByRole("status").filter({
    has: page.getByText("REC-MOBILE-001"),
  })).toBeVisible();
  expect(submittedReceipts).toHaveLength(1);
  expect(submittedReceipts[0]).toMatchObject({
    receiptNumber: "REC-MOBILE-001",
    lines: [{
      purchaseOrderLineId: "44444444-4444-4444-8444-444444444444",
      quantityReceived: "1",
      locationId: "66666666-6666-4666-8666-666666666666",
    }],
  });
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);
});

test("confine le défilement des tableaux Web à leurs conteneurs sur mobile", async ({ page }) => {
  await signIn(page);
  await page.waitForLoadState("networkidle");
  await page.setViewportSize({ width: 320, height: 800 });

  const tables = page.locator(".table-scroll");
  await expect(tables).not.toHaveCount(0);
  const dimensions = await tables.evaluateAll((elements) => elements.map((element) => ({
    clientWidth: element.clientWidth,
    overflowX: getComputedStyle(element).overflowX,
    scrollWidth: element.scrollWidth,
  })));
  expect(dimensions.filter((table) => (
    table.overflowX !== "auto" || table.scrollWidth <= table.clientWidth
  ))).toEqual([]);
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);
});

test("expose des noms et en-têtes accessibles pour les tableaux Web", async ({ page }) => {
  await signIn(page);
  await page.waitForLoadState("networkidle");

  const tables = page.locator(".table-scroll table");
  await expect(tables).not.toHaveCount(0);
  const semantics = await tables.evaluateAll((elements) => elements.map((table) => ({
    caption: table.querySelector("caption")?.textContent.trim() || "",
    headers: [...table.querySelectorAll("thead th")].map((header) => ({
      label: header.textContent.trim(),
      scope: header.getAttribute("scope"),
    })),
  })));
  expect(semantics.filter((table) => (
    !table.caption
    || table.headers.length === 0
    || table.headers.some((header) => !header.label || header.scope !== "col")
  ))).toEqual([]);
});

test("adapte le shell aux limites responsive sans débordement horizontal", async ({ page }) => {
  await signIn(page);
  await page.waitForLoadState("networkidle");

  const navigationTrigger = page.getByRole("button", { name: "Ouvrir la navigation" });
  for (const width of [640, 641, 900, 901]) {
    await page.setViewportSize({ width, height: 900 });
    if (width <= 900) {
      await expect(navigationTrigger).toBeVisible();
    } else {
      await expect(navigationTrigger).not.toBeVisible();
    }
    await expect.poll(() => page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    )).toBe(true);
  }
});

test("parcourt l’historique des réceptions avec la pagination du contrat GET", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Consulter la commande BC-2026-001" }).click();

  const receiptTable = page.getByRole("table", {
    name: "Réceptions de la commande BC-2026-001",
  });
  await expect(receiptTable).toContainText("REC-MOCK-001");
  await expect(receiptTable).not.toContainText("REC-MOCK-026");
  const receiptPagination = page.locator("#order-detail").getByRole("navigation", {
    name: "Pagination",
  });
  await expect(receiptPagination.getByText("Page 1 sur 2")).toBeVisible();

  const nextPageRequest = page.waitForRequest((request) => (
    request.method() === "GET"
    && request.url().includes("/api/v1/procurement/receipts?")
    && new URL(request.url()).searchParams.get("page") === "2"
  ));
  await receiptPagination.getByRole("button", { name: "Suivant" }).click();
  const request = await nextPageRequest;
  expect(new URL(request.url()).searchParams.get("purchaseOrderId"))
    .toBe("33333333-3333-4333-8333-333333333333");

  await expect(receiptTable).toContainText("REC-MOCK-026");
  await expect(receiptTable).not.toContainText("REC-MOCK-001");
  await expect(page.getByText("Page 2 sur 2")).toBeVisible();
});

test("expose les erreurs de connexion dans une région d’alerte", async ({ page }) => {
  await page.route("**/api/v1/auth/login", (route) => route.fulfill({
    status: 401,
    contentType: "application/json",
    body: JSON.stringify({ code: "INVALID_CREDENTIALS" }),
  }));
  await page.goto("/");
  await page.getByLabel("Code organisation").fill("SIGASP-DEV");
  await page.getByLabel("Adresse e-mail").fill("agent@example.test");
  await page.getByLabel("Mot de passe").fill("invalid-password");
  await page.getByRole("button", { name: "Se connecter" }).click();

  const alert = page.getByRole("alert").filter({ hasText: "Connexion impossible" });
  await expect(alert).toBeVisible();
  await expect(alert).toContainText("Connexion impossible");
  await expect(alert).toContainText("Le tenant, l’adresse ou le mot de passe est incorrect.");
  await expect(alert).not.toHaveAttribute("aria-live");
});

test("termine l’enrôlement MFA et contrôle les permissions affichées", async ({ page }) => {
  const cspViolations = await trackCspViolations(page);
  await signIn(page, "mfa@example.test");
  await expect(page.getByRole("heading", { name: "Protégez votre compte avec le MFA" })).toBeVisible();
  await expectTextContrast(page, null);
  await expect(page.getByRole("heading", { name: "Configuration MFA", level: 2 })).toBeVisible();
  await expectTextContrast(page, [
    ".page-lede",
    ".surface-card-title",
    ".card-description",
    ".field",
    ".field-hint",
    ".button--primary",
    ".button--secondary",
  ]);

  const currentPassword = page.locator("#mfa-password");
  await expect(currentPassword).toHaveAccessibleName("Mot de passe courant");
  await expect(currentPassword).toHaveAttribute("required", "");
  await currentPassword.fill("mock-password-for-e2e");
  await page.getByRole("button", { name: "Préparer l’enrôlement" }).click();
  await page.getByText("Afficher la clé de configuration").click();
  await expectTextContrast(page, null);
  await expect(page.getByText("Clé manuelle")).toBeVisible();
  const mfaCode = page.locator("#mfa-confirmation-code");
  await expect(mfaCode).toHaveAccessibleName("Code généré par votre application");
  await expect(mfaCode).toHaveAttribute("required", "");
  await mfaCode.fill("123456");
  await page.getByRole("button", { name: "Activer le MFA" }).click();
  await expect(page.getByRole("heading", { name: "Codes de secours" })).toBeVisible();
  await expectTextContrast(page, null);
  await expectTextContrast(page, [
    ".feedback--warning",
    ".recovery-code-list li",
    ".checkbox-field",
    ".button--primary",
  ]);
  await expect(page.getByText("A1B2-C3D4-E5F6-A7B8-C9D0")).toBeVisible();

  await page.getByLabel("J’ai enregistré mes codes de secours dans un endroit sûr.").check();
  await page.getByRole("button", { name: "Continuer vers l’espace métier" }).click();
  await expect(page.getByRole("heading", { name: "Réceptions de commandes" })).toBeVisible();

  await page.getByRole("button", { name: "Menu du compte" }).click();
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  const stockReads = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/stock/")) stockReads.push(request.url());
  });
  await signIn(page, "viewer@example.test");
  await page.getByRole("button", { name: "Consulter la commande BC-2026-001" }).click();
  await expect(page.getByText(
    "Votre compte doit posséder procurement:receipts:create pour enregistrer une réception.",
  )).toBeVisible();
  await expect(page.getByRole("heading", { name: "Enregistrer une réception" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "État du stock" })).toHaveCount(0);
  expect(stockReads).toEqual([]);
  expect(cspViolations, JSON.stringify(cspViolations)).toEqual([]);
});

test("consulte entrepôts, emplacements, catalogue, soldes et mouvements Stock en lecture seule", async ({ page }) => {
  const stockWrites = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/stock/") && request.method() !== "GET") {
      stockWrites.push(request.method());
    }
  });

  await signIn(page, "stock@example.test");
  await expect(page.getByRole("link", { name: "État du stock" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Réceptions de commandes" })).toHaveCount(0);
  await page.getByRole("link", { name: "État du stock" }).click();
  await expect(page.getByRole("heading", { name: "État du stock" })).toBeVisible();
  const warehouseSection = page.locator('section[aria-labelledby="stock-warehouses-title"]');
  const warehouseTable = page.getByRole("table", { name: "Entrepôts du stock" });
  const locationSection = page.locator('section[aria-labelledby="stock-locations-title"]');
  const locationTable = page.getByRole("table", { name: "Emplacements du stock" });
  const productTable = page.getByRole("table", { name: "Catalogue des produits en stock" });
  const movementTable = page.getByRole("table", { name: "Journal des mouvements de stock" });
  await expect(warehouseTable.getByRole("cell", { name: "WH-001", exact: true })).toBeVisible();
  const warehousePagination = warehouseSection.getByRole("navigation", { name: "Pagination" });
  await expect(warehousePagination.getByText("Page 1 sur 2")).toBeVisible();
  await warehousePagination.getByRole("button", { name: "Suivant" }).click();
  await expect(warehouseTable.getByRole("cell", { name: "WH-026", exact: true })).toBeVisible();

  await page.getByLabel("État des entrepôts").selectOption("false");
  await expect(warehouseTable.getByRole("cell", { name: "WH-002", exact: true })).toBeVisible();
  await expect(warehouseTable.getByRole("cell", { name: "WH-001", exact: true })).toHaveCount(0);
  await expect(warehouseSection.getByRole("navigation", { name: "Pagination" })).toHaveCount(0);

  const locationPagination = locationSection.getByRole("navigation", { name: "Pagination" });
  await expect(locationTable.getByRole("cell", { name: "LOC-001", exact: true })).toBeVisible();
  await expect(locationPagination.getByText("Page 1 sur 2")).toBeVisible();
  await locationPagination.getByRole("button", { name: "Suivant" }).click();
  await expect(locationTable.getByRole("cell", { name: "R-01", exact: true })).toBeVisible();
  await page.getByLabel("État des emplacements").selectOption("false");
  await expect(locationTable.getByRole("cell", { name: "LOC-001", exact: true })).toBeVisible();
  await expect(locationTable.getByRole("cell", { name: "R-01", exact: true })).toHaveCount(0);
  await expect(locationSection.getByRole("navigation", { name: "Pagination" })).toHaveCount(0);

  await expect(productTable.getByRole("cell", { name: "SKU-001", exact: true })).toBeVisible();
  await expect(movementTable.getByRole("cell", { name: "Entrée", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Consulter le solde du produit SKU-001" }).click();
  await expect(page.getByLabel("Solde global du produit")).toContainText("27 unit");
  expect(stockWrites).toEqual([]);
});

test("consulte les transferts visibles avec transfers:read sans proposer de mutation", async ({ page }) => {
  const transferRequests = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/transfers")) {
      transferRequests.push({ method: request.method(), url: request.url() });
    }
  });
  const listResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/transfers?")
  ));

  await signIn(page, "stock@example.test");
  const listResponse = await listResponsePromise;
  expect(listResponse.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Transferts" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Réceptions de commandes" })).toHaveCount(0);
  await page.getByRole("link", { name: "Transferts" }).click();
  await expect(page.getByRole("heading", { name: "Transferts de stock" })).toBeVisible();

  const transferTable = page.getByRole("table", { name: "Liste des transferts" });
  await expect(transferTable.getByRole("cell", {
    name: "12121212-1212-4121-8121-121212121212",
    exact: true,
  })).toBeVisible();
  await expect(transferTable.getByRole("cell", { name: "En attente", exact: true })).toBeVisible();
  const filteredResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/transfers?")
    && new URL(response.url()).searchParams.get("status") === "pending"
  ));
  await page.getByLabel("Filtrer par statut").selectOption("pending");
  expect((await filteredResponsePromise).status()).toBe(200);

  const detailResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/transfers/12121212-1212-4121-8121-121212121212")
  ));
  await page.getByRole("button", {
    name: "Consulter le transfert 12121212-1212-4121-8121-121212121212",
  }).click();
  expect((await detailResponsePromise).status()).toBe(200);
  const transferDetail = page.locator(".surface-card").filter({
    has: page.getByRole("heading", { name: "Détail du transfert" }),
  });
  await expect(transferDetail.getByRole("heading", { name: "Détail du transfert" })).toBeVisible();
  await expect(transferDetail.getByText("Réapprovisionnement entre entrepôts", {
    exact: false,
  })).toBeVisible();
  await expect(transferDetail.getByRole("table", { name: "Lignes du transfert" })
    .getByRole("cell", { name: "55555555-5555-4555-8555-555555555555", exact: true })).toBeVisible();
  await expect(transferDetail.getByText("Aucun workflow d’approbation lié.")).toBeVisible();
  expect(transferRequests.length).toBeGreaterThanOrEqual(3);
  expect(transferRequests.every((request) => request.method === "GET")).toBe(true);
});

test("consulte les lots visibles avec lots:read sans proposer de mutation", async ({ page }) => {
  const lotRequests = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/lots")) {
      lotRequests.push({ method: request.method(), url: request.url() });
    }
  });
  const listResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/lots?")
  ));

  await signIn(page, "stock@example.test");
  expect((await listResponsePromise).status()).toBe(200);
  await expect(page.getByRole("link", { name: "Lots" })).toBeVisible();
  await page.getByRole("link", { name: "Lots" }).click();
  await expect(page.getByRole("heading", { name: "Traçabilité des lots" })).toBeVisible();

  const lotTable = page.getByRole("table", { name: "Liste des lots" });
  await expect(lotTable.getByRole("cell", { name: "LOT-DEMO-001", exact: true })).toBeVisible();
  await expect(lotTable.getByRole("cell", { name: "Actif", exact: true })).toBeVisible();

  const balanceResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith(`/api/v1/lots/19191919-1919-4191-9191-191919191919/balance`)
  ));
  await page.getByRole("button", { name: "Consulter le solde du lot LOT-DEMO-001" }).click();
  expect((await balanceResponsePromise).status()).toBe(200);
  await expect(page.getByRole("status", { name: "Solde du lot" })).toContainText("12");

  await page.getByLabel("Emplacement (UUID, facultatif)").fill(
    "66666666-6666-4666-8666-666666666666",
  );
  const locationBalancePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && new URL(response.url()).pathname === "/api/v1/lots/19191919-1919-4191-9191-191919191919/balance"
    && new URL(response.url()).searchParams.get("locationId") === "66666666-6666-4666-8666-666666666666"
  ));
  await page.getByRole("button", { name: "Actualiser le solde" }).click();
  expect((await locationBalancePromise).status()).toBe(200);
  await expect(page.getByRole("status", { name: "Solde du lot" })).toContainText("7");
  expect(lotRequests.every((request) => request.method === "GET")).toBe(true);
});

test("consulte les retards et l’historique Workflow sans transition ni affectation", async ({ page }) => {
  const workflowRequests = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/workflows/")) {
      workflowRequests.push({ method: request.method(), url: request.url() });
    }
  });
  const definitionsResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/workflows/definitions")
  ));
  const overdueResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/workflows/overdue")
  ));

  await signIn(page, "workflow@example.test");
  const [definitionsResponse, overdueResponse] = await Promise.all([
    definitionsResponsePromise,
    overdueResponsePromise,
  ]);
  expect(definitionsResponse.status()).toBe(200);
  expect(overdueResponse.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Workflow" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Transferts" })).toHaveCount(0);
  await page.getByRole("link", { name: "Workflow" }).click();
  await expect(page.getByRole("heading", { name: "Suivi des échéances" })).toBeVisible();

  const overdueTable = page.getByRole("table", { name: "Affectations Workflow échues" });
  await expect(overdueTable.getByRole("cell", {
    name: "DEMO_APPROVAL · Approbation de démonstration",
    exact: true,
  })).toBeVisible();
  await expect(overdueTable.getByRole("cell", { name: "pending", exact: true })).toBeVisible();

  const instanceResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/workflows/instances/16161616-1616-4161-8161-161616161616")
  ));
  await page.getByRole("button", {
    name: "Consulter l’instance Workflow 16161616-1616-4161-8161-161616161616",
  }).click();
  expect((await instanceResponsePromise).status()).toBe(200);

  const instanceDetail = page.locator(".surface-card").filter({
    has: page.getByRole("heading", { name: "Détail de l’instance Workflow" }),
  });
  await expect(instanceDetail.getByRole("heading", {
    name: "Détail de l’instance Workflow",
  })).toBeVisible();
  await expect(instanceDetail.getByRole("table", {
    name: "Historique des affectations Workflow",
  }).getByRole("cell", { name: "Affectation de démonstration", exact: true })).toBeVisible();
  await expect(instanceDetail.getByText("Aucune transition")).toBeVisible();
  expect(workflowRequests.length).toBeGreaterThanOrEqual(3);
  expect(workflowRequests.every((request) => request.method === "GET")).toBe(true);
});

test("applique une transition Workflow définie et rafraîchit l’instance", async ({ page }) => {
  await signIn(page, "workflow-operator@example.test");
  await page.getByRole("link", { name: "Workflow" }).click();
  await page.getByRole("button", {
    name: "Consulter l’instance Workflow 16161616-1616-4161-8161-161616161616",
  }).click();

  const instanceDetail = page.locator(".surface-card").filter({
    has: page.getByRole("heading", { name: "Détail de l’instance Workflow" }),
  });
  await expect(instanceDetail.getByRole("heading", {
    name: "Faire progresser l’instance",
  })).toBeVisible();
  await instanceDetail.getByLabel("État cible").selectOption("approved");
  await instanceDetail.getByLabel("Motif").fill("Contrôle métier terminé");

  const transitionResponse = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/workflows/instances/16161616-1616-4161-8161-161616161616/transitions")
  ));
  await instanceDetail.getByRole("button", { name: "Confirmer la transition" }).click();
  expect((await transitionResponse).status()).toBe(201);
  await expect(instanceDetail.getByText("approved · version 2")).toBeVisible();
  await expect(instanceDetail.getByRole("cell", { name: "Contrôle métier terminé" })).toBeVisible();
});

test("consulte Finance avec les permissions de lecture sans proposer de mutation comptable", async ({ page }) => {
  const financeRequests = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/finance/")) {
      financeRequests.push({ method: request.method(), url: request.url() });
    }
  });
  const listPaths = [
    "/api/v1/finance/accounts?",
    "/api/v1/finance/budgets?",
    "/api/v1/finance/journals?",
    "/api/v1/finance/payments?",
  ];
  const listResponses = listPaths.map((path) => page.waitForResponse((response) => (
    response.request().method() === "GET" && response.url().includes(path)
  )));

  await signIn(page, "finance@example.test");
  const responses = await Promise.all(listResponses);
  expect(responses.map((response) => response.status())).toEqual([200, 200, 200, 200]);
  await expect(page.getByRole("link", { name: "Finance" })).toBeVisible();
  await page.getByRole("link", { name: "Finance" }).click();
  await expect(page.getByRole("heading", { name: "Vue financière" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Plan comptable Finance" })
    .getByRole("cell", { name: "Caisse principale", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Budgets Finance" })
    .getByRole("cell", { name: "15000.00", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Journaux comptabilisés" })
    .getByRole("cell", { name: "Facture fournisseur", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Paiements comptabilisés" })
    .getByRole("cell", { name: "125.50", exact: true })).toBeVisible();

  const journalDetailPromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/finance/journals/23232323-2323-4323-8323-232323232323")
  ));
  await page.getByRole("button", {
    name: "Consulter le journal 23232323-2323-4323-8323-232323232323",
  }).click();
  expect((await journalDetailPromise).status()).toBe(200);
  await expect(page.getByRole("table", { name: "Lignes du journal" })
    .getByRole("cell", { name: "125.50", exact: true }).first()).toBeVisible();

  const paymentDetailPromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/finance/payments/25252525-2525-4525-8525-252525252525")
  ));
  await page.getByRole("button", {
    name: "Consulter le paiement 25252525-2525-4525-8525-252525252525",
  }).click();
  expect((await paymentDetailPromise).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Détail du paiement" })).toBeVisible();
  expect(financeRequests.every((request) => request.method === "GET")).toBe(true);
});

test("crée un budget immuable en conservant le montant décimal comme chaîne", async ({ page }) => {
  await signIn(page, "finance-manager@example.test");
  await page.getByRole("link", { name: "Finance" }).click();
  await page.getByRole("button", { name: "Créer un budget" }).click();
  await page.locator("#finance-budget-code").fill("TEST-2027");
  await page.locator("#finance-budget-name").fill("Budget de test 2027");
  await page.locator("#finance-budget-create-account").selectOption("21212121-2121-4121-8121-212121212121");
  await page.locator("#finance-budget-start").fill("2027-01-01");
  await page.locator("#finance-budget-end").fill("2027-12-31");
  await page.locator("#finance-budget-amount").fill("1234.50");

  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/finance/budgets")
  ));
  await page.getByRole("button", { name: "Créer le budget" }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  expect(await response.request().postDataJSON()).toMatchObject({ amount: "1234.50", periodStart: "2027-01-01" });
  await expect(page.getByRole("heading", { name: "Budgets et consommation" })).toBeVisible();
});

test("comptabilise un paiement et l'annule par contre-ecriture sous permissions Finance", async ({ page }) => {
  await signIn(page, "finance-manager@example.test");
  await page.getByRole("link", { name: "Finance" }).click();
  await page.getByRole("button", { name: "Comptabiliser un paiement" }).click();
  await page.locator("#finance-payment-cash-account").selectOption("20202020-2020-4020-8020-202020202020");
  await page.locator("#finance-payment-counter-account").selectOption("21212121-2121-4121-8121-212121212121");
  await page.locator("#finance-payment-budget").selectOption("22222222-2222-4222-8222-222222222223");
  await page.locator("#finance-payment-amount-create").fill("10.25");
  await page.locator("#finance-payment-currency-create").fill("XOF");
  await page.locator("#finance-payment-reference-create").fill("PAY-WEB-001");
  await page.locator("#finance-payment-description-create").fill("Paiement de test Web");

  let submittedPayment;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/v1/finance/payments")) submittedPayment = request.postDataJSON();
  });
  const paymentResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/finance/payments")
  ));
  await page.locator("#finance-payment-submit").click();
  expect((await paymentResponsePromise).status()).toBe(201);
  expect(submittedPayment).toMatchObject({
    direction: "outgoing",
    amount: "10.25",
    currency: "XOF",
    reference: "PAY-WEB-001",
    cashAccountId: "20202020-2020-4020-8020-202020202020",
    counterAccountId: "21212121-2121-4121-8121-212121212121",
    budgetId: "22222222-2222-4222-8222-222222222223",
    idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/i),
  });
  await expect(page.getByRole("heading", { name: "Détail du paiement" })).toBeVisible();
  await page.getByRole("button", { name: "Annuler par contre-ecriture" }).click();
  await page.locator("#finance-payment-reversal-date").fill("2026-12-06");
  await page.locator("#finance-payment-reversal-reason").fill("Annulation de test Web");
  await page.locator("#finance-payment-reversal-confirm").check();

  let submittedReversal;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/v1/finance/payments/25252525-2525-4525-8525-252525252525/reverse")) submittedReversal = request.postDataJSON();
  });
  const reversalResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/finance/payments/25252525-2525-4525-8525-252525252525/reverse")
  ));
  await page.locator("#finance-payment-reversal-submit").click();
  expect((await reversalResponsePromise).status()).toBe(201);
  expect(submittedReversal).toMatchObject({
    reversalDate: "2026-12-06",
    reason: "Annulation de test Web",
    idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/i),
  });
  await expect(page.getByText("Contrepassé", { exact: true })).toBeVisible();
});

test("garde les tableaux Finance défilants sans débordement de page sur mobile", async ({ page }) => {
  const listPaths = [
    "/api/v1/finance/accounts?",
    "/api/v1/finance/budgets?",
    "/api/v1/finance/journals?",
    "/api/v1/finance/payments?",
  ];
  const listResponses = listPaths.map((path) => page.waitForResponse((response) => (
    response.request().method() === "GET" && response.url().includes(path)
  )));

  await signIn(page, "finance@example.test");
  await Promise.all(listResponses);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByRole("button", { name: "Ouvrir la navigation" }).click();
  const navigationDialog = page.getByRole("dialog", { name: "SIGASP" });
  await navigationDialog.getByRole("link", { name: "Finance", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Vue financière" })).toBeVisible();
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);

  const financeWorkspace = page.locator("#finance").locator("xpath=..");
  const tableScroll = financeWorkspace.locator(".table-scroll").first();
  await expect(tableScroll).toBeVisible();
  const dimensions = await tableScroll.evaluate((element) => ({
    clientWidth: element.clientWidth,
    overflowX: getComputedStyle(element).overflowX,
    scrollWidth: element.scrollWidth,
  }));
  expect(dimensions.overflowX).toBe("auto");
  expect(dimensions.scrollWidth).toBeGreaterThan(dimensions.clientWidth);
  await tableScroll.evaluate((element) => {
    element.scrollLeft = element.scrollWidth;
  });
  expect(await tableScroll.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
});

test("gère les terminaux Offline et acquitte explicitement les résultats chargés", async ({ page }) => {
  const offlineRequests = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/offline/")) {
      offlineRequests.push({ method: request.method(), url: request.url() });
    }
  });
  const devicesResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/offline/devices")
  ));
  const outboxResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/offline/outbox?")
  ));

  await signIn(page, "offline@example.test");
  const [devicesResponse, outboxResponse] = await Promise.all([
    devicesResponsePromise,
    outboxResponsePromise,
  ]);
  expect(devicesResponse.status()).toBe(200);
  expect(outboxResponse.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Synchronisation hors ligne" })).toBeVisible();
  await page.getByRole("link", { name: "Synchronisation hors ligne" }).click();
  await expect(page.getByRole("heading", {
    name: "État de la synchronisation hors ligne",
  })).toBeVisible();
  await expect(page.getByRole("table", { name: "Terminaux hors ligne visibles" })
    .getByRole("cell", { name: "Tablette de démonstration", exact: true })).toBeVisible();
  const outboxTable = page.getByRole("table", { name: "Événements d’outbox non acquittés" });
  await expect(outboxTable.getByRole("cell", { name: "stock.movement.record", exact: true })).toBeVisible();
  await expect(outboxTable.getByRole("cell", { name: "Ressource 77777777-7777-4777-8777-777777777777" }))
    .toBeVisible();
  expect(offlineRequests.length).toBeGreaterThanOrEqual(2);
  await page.locator("#offline-device-name").fill("Tablette terrain test");
  await page.locator("#offline-device-platform").fill("Android");
  await page.locator("#offline-device-version").fill("2.1.0");
  const registerPromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/offline/devices")
  ));
  await page.getByRole("button", { name: "Enregistrer le terminal" }).click();
  expect((await registerPromise).status()).toBe(201);
  await expect(page.getByRole("cell", { name: "Tablette terrain test", exact: true })).toBeVisible();

  const newDeviceRow = page.getByRole("table", { name: "Terminaux hors ligne visibles" })
    .getByRole("row").filter({ hasText: "Tablette terrain test" });
  await newDeviceRow.getByRole("checkbox").check();
  const revokePromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().includes("/revoke")
  ));
  await newDeviceRow.getByRole("button", { name: "Révoquer" }).click();
  expect((await revokePromise).status()).toBe(201);
  await page.getByRole("checkbox").last().check();
  const ackPromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/offline/outbox/ack")
  ));
  await page.getByRole("button", { name: "Acquitter les événements chargés" }).click();
  expect((await ackPromise).status()).toBe(201);
  await expect(page.getByText("Aucun événement en attente")).toBeVisible();
  expect(offlineRequests.map((request) => request.method)).toEqual(expect.arrayContaining(["GET", "POST"]));
});

test("consulte les factures fournisseurs et leurs écarts sans mutation", async ({ page }) => {
  const invoiceRequests = [];
  const purchaseRequestReads = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/procurement/invoices")) {
      invoiceRequests.push({ method: request.method(), url: request.url() });
    }
    if (request.url().includes("/api/v1/procurement/requests")) {
      purchaseRequestReads.push(request.method());
    }
  });
  const invoiceListResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/invoices?")
  ));

  await signIn(page, "invoice@example.test");
  const invoiceListResponse = await invoiceListResponsePromise;
  expect(invoiceListResponse.status()).toBe(200);
  await expect(page.getByRole("link", { name: "Factures fournisseurs" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Réceptions de commandes" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Demandes d’achat" })).toHaveCount(0);
  expect(purchaseRequestReads).toEqual([]);
  await page.getByRole("link", { name: "Factures fournisseurs" }).click();
  const invoiceTable = page.getByRole("table", { name: "Factures fournisseurs" });
  await expect(invoiceTable.getByRole("cell", { name: "FAC-2026-001", exact: true })).toBeVisible();
  await expect(invoiceTable.getByText("Écart en attente", { exact: true })).toBeVisible();

  await page.getByLabel("État du rapprochement").selectOption("exception_pending");
  await page.getByLabel("Identifiant de commande").fill("33333333-3333-4333-8333-333333333333");
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect.poll(() => invoiceRequests.some(({ url }) => (
    url.includes("status=exception_pending")
    && url.includes("purchaseOrderId=33333333-3333-4333-8333-333333333333")
  ))).toBe(true);
  const detailResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/procurement/invoices/29292929-2929-4929-8929-292929292929")
  ));
  await page.getByRole("button", { name: "Consulter la facture FAC-2026-001" }).click();
  expect((await detailResponsePromise).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Détail de la facture fournisseur" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Lignes et comparaison de la facture" })
    .getByRole("cell", { name: "14.0000", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Lignes et comparaison de la facture" })
    .getByRole("cell", { name: "12.0000", exact: true })).toBeVisible();
  await expect(page.getByText("État de l’approbation liée", { exact: true }).locator(".."))
    .toContainText("pending");
  expect(invoiceRequests.length).toBeGreaterThanOrEqual(3);
  expect(invoiceRequests.every((request) => request.method === "GET")).toBe(true);
});

test("crée une facture fournisseur idempotente à partir des lignes de commande", async ({ page }) => {
  let submittedInvoice;
  page.on("request", async (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/v1/procurement/invoices")) {
      submittedInvoice = request.postDataJSON();
    }
  });
  const listResponse = page.waitForResponse((response) => (
    response.request().method() === "GET" && response.url().includes("/api/v1/procurement/invoices?")
  ));
  await signIn(page, "invoice-create@example.test");
  await listResponse;
  await page.getByRole("link", { name: "Factures fournisseurs" }).click();
  await page.getByRole("button", { name: "Enregistrer une facture" }).click();
  await page.getByLabel("Commande fournisseur").selectOption("33333333-3333-4333-8333-333333333333");
  await expect(page.getByText("Carton de fournitures", { exact: true })).toBeVisible();
  await page.getByRole("checkbox", { name: /Inclure la ligne 1/ }).check();
  await page.getByLabel("Numéro de facture").fill("FAC-2026-NEW");
  await page.getByLabel("Quantité facturée").fill("2.000");
  await page.getByLabel("Prix unitaire facturé").fill("12.0000");
  const createResponse = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/procurement/invoices")
  ));
  await page.getByRole("button", { name: "Enregistrer la facture" }).click();
  expect((await createResponse).status()).toBe(201);
  expect(submittedInvoice).toMatchObject({
    purchaseOrderId: "33333333-3333-4333-8333-333333333333",
    invoiceNumber: "FAC-2026-NEW",
    currency: "XOF",
    lines: [{
      purchaseOrderLineId: "44444444-4444-4444-8444-444444444444",
      quantityInvoiced: "2.000",
      unitPrice: "12.0000",
    }],
  });
  expect(submittedInvoice.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
  await expect(page.getByRole("alert").filter({ hasText: "FAC-2026-NEW enregistrée" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Factures fournisseurs" })
    .getByRole("cell", { name: "FAC-2026-NEW", exact: true })).toBeVisible();
});

test("accepte un écart de facture seulement après approbation Workflow et confirmation", async ({ page }) => {
  const listResponse = page.waitForResponse((response) => (
    response.request().method() === "GET" && response.url().includes("/api/v1/procurement/invoices?")
  ));
  await signIn(page, "invoice-approver@example.test");
  await listResponse;
  await page.getByRole("link", { name: "Factures fournisseurs" }).click();
  await page.getByRole("button", { name: "Consulter la facture FAC-2026-001" }).click();
  await expect(page.getByText(/approved/)).toBeVisible();
  await page.getByRole("checkbox").check();
  const acceptResponse = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/procurement/invoices/29292929-2929-4929-8929-292929292929/accept-exception")
  ));
  await page.getByRole("button", { name: /Accepter/ }).click();
  expect((await acceptResponse).status()).toBe(201);
  await expect(page.getByRole("article").getByText("Écart accepté", { exact: true })).toBeVisible();
});

test("consulte les demandes d’achat et compare les offres sans mutation", async ({ page }) => {
  const requestReads = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/procurement/requests")) {
      requestReads.push({ method: request.method(), url: request.url() });
    }
  });
  const initialListResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/requests?")
  ));

  await signIn(page);
  expect((await initialListResponsePromise).status()).toBe(200);
  await expect(page.getByRole("link", { name: "Demandes d’achat" })).toBeVisible();
  await page.getByRole("link", { name: "Demandes d’achat" }).click();
  const requestTable = page.getByRole("table", { name: "Demandes d’achat" });
  await expect(requestTable.getByRole("cell", { name: "DA-2026-001", exact: true })).toBeVisible();

  await page.getByLabel("État de la demande").selectOption("awarded");
  await page.getByLabel("Code ou titre").fill("DA-2026-001");
  const filteredListResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/requests?")
    && new URL(response.url()).searchParams.get("status") === "awarded"
    && new URL(response.url()).searchParams.get("search") === "DA-2026-001"
  ));
  await page.getByRole("button", { name: "Filtrer les demandes" }).click();
  expect((await filteredListResponsePromise).status()).toBe(200);
  await expect(requestTable.getByRole("cell", { name: "Attribuée", exact: true })).toBeVisible();

  const detailResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/procurement/requests/31313131-3131-4131-8131-313131313131")
  ));
  const comparisonResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith(
      "/api/v1/procurement/requests/31313131-3131-4131-8131-313131313131/quote-comparison",
    )
  ));
  await page.getByRole("button", { name: "Consulter la demande DA-2026-001" }).click();
  expect((await detailResponsePromise).status()).toBe(200);
  expect((await comparisonResponsePromise).status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Détail de la demande d’achat" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Lignes de la demande d’achat" })
    .getByRole("cell", { name: "2.000", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Comparaison des offres" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Offre OFFRE-2026-001" })).toBeVisible();
  await expect(page.getByText("Total retourné par l’API", { exact: true }).locator(".."))
    .toContainText("250.0000000 XOF");
  await expect(page.getByRole("table", { name: "Lignes de l’offre OFFRE-2026-001" })
    .getByRole("cell", { name: "250.0000000", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Déposer une offre|Attribuer une offre/ }))
    .toHaveCount(0);
  expect(requestReads.length).toBeGreaterThanOrEqual(4);
  expect(requestReads.every((request) => request.method === "GET")).toBe(true);
});

test("creates a stock-linked purchase request with decimal strings and refreshes the register", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Demandes d’achat" }).click();
  await page.getByRole("button", { name: "Nouvelle demande" }).click();
  await page.locator("#purchase-request-code").fill("DA-WEB-E2E-001");
  await page.locator("#purchase-request-title").fill("Papeterie E2E");
  await page.locator("#purchase-request-currency").fill("XOF");
  await page.locator("#purchase-request-line-0-product").selectOption("55555555-5555-4555-8555-555555555555");
  await page.locator("#purchase-request-line-0-description").fill("Cahiers");
  await page.locator("#purchase-request-line-0-quantity").fill("2.500");
  await page.locator("#purchase-request-line-0-price").fill("150.2500");

  let submitted;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/v1/procurement/requests")) {
      submitted = request.postDataJSON();
    }
  });
  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/procurement/requests")
  ));
  await page.getByRole("button", { name: "Créer la demande" }).click();
  expect((await responsePromise).status()).toBe(201);
  expect(submitted).toMatchObject({
    code: "DA-WEB-E2E-001",
    currency: "XOF",
    idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/i),
    lines: [{ productId: "55555555-5555-4555-8555-555555555555", description: "Cahiers", quantity: "2.500", unit: "unit", estimatedUnitPrice: "150.2500" }],
  });
  await expect(page.getByRole("status").filter({ hasText: "Demande d’achat créée" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Demandes d’achat" })
    .getByRole("cell", { name: "DA-WEB-E2E-001", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Consulter la demande DA-WEB-E2E-001" }).click();
  await page.locator("#purchase-quote-supplier").selectOption("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
  await page.locator("#purchase-quote-reference").fill("OFFRE-WEB-E2E-001");
  await page.locator("#purchase-quote-delivery-days").fill("3");
  await page.locator("#purchase-quote-line-0-price").fill("150.2500");
  let submittedQuote;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/v1/procurement/requests/49494949-4949-4949-8949-494949494949/quotes")) {
      submittedQuote = request.postDataJSON();
    }
  });
  const quoteResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/procurement/requests/49494949-4949-4949-8949-494949494949/quotes")
  ));
  await page.locator("#purchase-quote-submit").click();
  expect((await quoteResponsePromise).status()).toBe(201);
  expect(submittedQuote).toMatchObject({
    supplierId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    quoteReference: "OFFRE-WEB-E2E-001",
    currency: "XOF",
    deliveryDays: 3,
    lines: [{ requestLineId: "50505050-5050-4050-8050-000000000001", unitPrice: "150.2500" }],
  });
  expect(submittedQuote.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
  await expect(page.getByRole("heading", { name: "Offre OFFRE-WEB-E2E-001" })).toBeVisible();

  await page.getByLabel("Je confirme l'attribution et l'emission de la commande fournisseur.").check();
  let submittedAward;
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/v1/procurement/requests/49494949-4949-4949-8949-494949494949/award")) {
      submittedAward = request.postDataJSON();
    }
  });
  const awardResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/procurement/requests/49494949-4949-4949-8949-494949494949/award")
  ));
  await page.locator("#purchase-award-submit").click();
  expect((await awardResponsePromise).status()).toBe(201);
  expect(submittedAward).toMatchObject({
    quoteId: "53535353-5353-4353-8353-535353535353",
    idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/i),
  });
  await expect(page.getByRole("status").filter({ hasText: "Commande créée : BC-2026-001" })).toBeVisible();
});

test("hides purchase request creation without procurement:requests:create", async ({ page }) => {
  const writes = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/procurement/requests")) writes.push(request.method());
  });
  await signIn(page, "request-viewer@example.test");
  await page.getByRole("link", { name: "Demandes d’achat" }).click();
  await expect(page.getByRole("table", { name: "Demandes d’achat" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Nouvelle demande" })).toHaveCount(0);
  await page.getByRole("button", { name: /Consulter la demande/ }).first().click();
  await expect(page.locator("#purchase-award-form")).toHaveCount(0);
  await expect(page.locator("#purchase-quote-create-form")).toHaveCount(0);
  expect(writes.every((method) => method === "GET")).toBe(true);
});

test("consulte et filtre le répertoire fournisseurs sans mutation", async ({ page }) => {
  const supplierReads = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/procurement/suppliers")) {
      supplierReads.push({ method: request.method(), url: request.url() });
    }
  });
  const initialListResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/suppliers?")
  ));

  await signIn(page);
  expect((await initialListResponsePromise).status()).toBe(200);
  await expect(page.getByRole("link", { name: "Fournisseurs", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Fournisseurs", exact: true }).click();
  const supplierTable = page.getByRole("table", { name: "Répertoire des fournisseurs" });
  await expect(supplierTable.getByRole("cell", { name: "FOURN-001", exact: true })).toBeVisible();
  await expect(supplierTable.getByRole("cell", { name: "Fournisseur inactif", exact: true }))
    .toBeVisible();

  await page.getByLabel("Code, nom ou e-mail").fill("contact@fournisseur.example.test");
  await page.getByLabel("État du fournisseur").selectOption("true");
  const filteredListResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/suppliers?")
    && new URL(response.url()).searchParams.get("active") === "true"
    && new URL(response.url()).searchParams.get("search") === "contact@fournisseur.example.test"
  ));
  await page.getByRole("button", { name: "Filtrer les fournisseurs" }).click();
  expect((await filteredListResponsePromise).status()).toBe(200);
  await expect(supplierTable.getByRole("cell", { name: "FOURN-001", exact: true })).toBeVisible();
  await expect(supplierTable.getByRole("cell", { name: "FOURN-002", exact: true })).toHaveCount(0);

  await page.getByLabel("Code, nom ou e-mail").fill("");
  await page.getByLabel("État du fournisseur").selectOption("false");
  const inactiveListResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/procurement/suppliers?")
    && new URL(response.url()).searchParams.get("active") === "false"
    && !new URL(response.url()).searchParams.get("search")
  ));
  await page.getByRole("button", { name: "Filtrer les fournisseurs" }).click();
  expect((await inactiveListResponsePromise).status()).toBe(200);
  await expect(supplierTable.getByRole("cell", { name: "Fournisseur inactif", exact: true }))
    .toBeVisible();
  expect(supplierReads.length).toBeGreaterThanOrEqual(4);
  expect(supplierReads.every((request) => request.method === "GET")).toBe(true);
});

test("consulte les métadonnées paginées des clés API sans secret et garde les lectures en GET", async ({ page }) => {
  const apiKeyReads = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/auth/api-keys")) {
      apiKeyReads.push({ method: request.method(), url: request.url() });
    }
  });
  const firstPageResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/auth/api-keys?")
    && new URL(response.url()).searchParams.get("page") === "1"
    && new URL(response.url()).searchParams.get("limit") === "25"
  ));

  await signIn(page);
  const firstPageResponse = await firstPageResponsePromise;
  expect(firstPageResponse.status()).toBe(200);
  const firstPage = await firstPageResponse.json();
  expect(firstPage.pagination).toEqual({ page: 1, limit: 25, total: 26, pages: 2 });
  expect(firstPage.data.every((key) => (
    !Object.hasOwn(key, "apiKey")
    && !Object.hasOwn(key, "key_hash")
    && !Object.hasOwn(key, "token_hash")
  ))).toBe(true);
  await expect(page.getByRole("link", { name: "Clés API", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Clés API", exact: true }).click();

  const apiKeySection = page.getByRole("region", { name: "Répertoire des clés API" });
  const apiKeyTable = page.getByRole("table", { name: "Répertoire des clés API" });
  await expect(apiKeyTable.getByRole("cell", {
    name: "Clé stock de démonstration",
    exact: true,
  })).toBeVisible();
  await expect(apiKeyTable.getByRole("cell", { name: "stock:read", exact: true })).toBeVisible();

  const secondPageResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().includes("/api/v1/auth/api-keys?")
    && new URL(response.url()).searchParams.get("page") === "2"
  ));
  await apiKeySection.getByRole("navigation", { name: "Pagination" })
    .getByRole("button", { name: "Suivant" }).click();
  expect((await secondPageResponsePromise).status()).toBe(200);
  await expect(apiKeyTable.getByRole("cell", { name: "Clé API 26", exact: true })).toBeVisible();
  await expect(apiKeyTable.getByRole("cell", {
    name: "procurement:read",
    exact: true,
  })).toBeVisible();
  expect(apiKeyReads.length).toBe(2);
  expect(apiKeyReads.every((request) => request.method === "GET")).toBe(true);
  await expect(page.getByRole("button", { name: "Nouvelle clé API" })).toBeVisible();
  await expect(apiKeyTable.getByRole("button", { name: /Révoquer la clé/ })).toHaveCount(1);
});

test("masque les clés API et n’envoie pas de requête sans api-keys:manage", async ({ page }) => {
  const apiKeyReads = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/auth/api-keys")) {
      apiKeyReads.push(request.method());
    }
  });

  await signIn(page, "stock@example.test");

  await expect(page.getByRole("link", { name: "Clés API", exact: true })).toHaveCount(0);
  expect(apiKeyReads).toEqual([]);
});

test("crée une clé API avec MFA, affiche son secret une fois puis la révoque", async ({ page }) => {
  const keyWrites = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/auth/api-keys") && request.method() !== "GET") {
      keyWrites.push({ method: request.method(), url: request.url(), body: request.postDataJSON() });
    }
  });
  const listResponse = page.waitForResponse((response) => (
    response.request().method() === "GET" && response.url().includes("/api/v1/auth/api-keys?")
  ));
  await signIn(page, "api-key-admin@example.test");
  await listResponse;
  await page.getByRole("link", { name: "Clés API" }).click();
  await page.getByRole("button", { name: "Nouvelle clé API" }).click();
  await page.locator("#api-key-name").fill("Robot terrain E2E");
  await page.getByLabel("stock:read").check();
  await page.locator("#api-key-current-password").fill("CorrectHorseBattery7!");
  await page.locator("#api-key-mfa-code").fill("123456");
  const createPromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/auth/api-keys")
  ));
  await page.getByRole("button", { name: "Créer et afficher le secret" }).click();
  expect((await createPromise).status()).toBe(201);
  await expect(page.getByTestId("api-key-secret")).toContainText("sigasp_test_once_");
  expect(keyWrites[0].body).toMatchObject({ name: "Robot terrain E2E", permissions: ["stock:read"], expiresInDays: 30 });
  expect(keyWrites[0].body.currentPassword).toBe("CorrectHorseBattery7!");
  expect(keyWrites[0].body.mfaCode).toBe("123456");
  await page.getByRole("button", { name: "J’ai copié le secret" }).click();
  await expect(page.getByTestId("api-key-secret")).toHaveCount(0);

  const keyRow = page.getByRole("table", { name: "Répertoire des clés API" })
    .getByRole("row").filter({ hasText: "Robot terrain E2E" });
  await expect(keyRow).toBeVisible();
  await keyRow.getByRole("button", { name: "Révoquer la clé Robot terrain E2E" }).click();
  await page.locator("#api-key-revoke-password").fill("CorrectHorseBattery7!");
  await page.locator("#api-key-revoke-mfa-code").fill("654321");
  await page.getByRole("checkbox").check();
  const revokePromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().includes("/revoke")
  ));
  await page.getByRole("button", { name: "Confirmer la révocation" }).click();
  expect((await revokePromise).status()).toBe(200);
  await expect(keyRow).toContainText("Déjà révoquée");
  expect(keyWrites[1].body).toEqual({ currentPassword: "CorrectHorseBattery7!", mfaCode: "654321" });
});

test("consulte la politique MFA sans exposer de modification", async ({ page }) => {
  const policyRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/auth/mfa/policy")) {
      policyRequests.push(request.method());
    }
  });
  const policyResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/auth/mfa/policy")
  ));

  await signIn(page);
  const policyResponse = await policyResponsePromise;
  expect(policyResponse.status()).toBe(200);
  expect(await policyResponse.json()).toEqual({ requiredRoles: ["ORG_ADMIN"] });
  await expect(page.getByRole("link", { name: "Politique MFA", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Politique MFA", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Rôles concernés" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Rôles soumis au MFA obligatoire" })
    .getByText("ORG_ADMIN", { exact: true })).toBeVisible();
  expect(policyRequests).toEqual(["GET"]);
  const policyWorkspace = page.locator(".page-stack").filter({
    has: page.getByRole("heading", { name: "Politique MFA" }),
  });
  await expect(policyWorkspace.getByRole("button", { name: /Modifier|Enregistrer/ })).toHaveCount(0);
});

test("masque la politique MFA et n’envoie pas de requête sans auth:mfa:manage", async ({ page }) => {
  const policyRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/auth/mfa/policy")) {
      policyRequests.push(request.method());
    }
  });

  await signIn(page, "stock@example.test");

  await expect(page.getByRole("link", { name: "Politique MFA", exact: true })).toHaveCount(0);
  expect(policyRequests).toEqual([]);
});

test("approuve une récupération MFA avec step-up et confirmation opérateur", async ({ page }) => {
  const recoveryRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/auth/mfa/recovery-requests")) {
      recoveryRequests.push(request.method());
    }
  });
  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/auth/mfa/recovery-requests")
  ));

  await signIn(page);
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  expect(await response.json()).toHaveLength(1);
  await expect(page.getByRole("link", { name: "Récupérations MFA", exact: true }))
    .toBeVisible();
  await page.getByRole("link", { name: "Récupérations MFA", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Demandes en attente" })).toBeVisible();
  const requestTable = page.getByRole("table", {
    name: "Demandes de récupération MFA en attente",
  });
  await expect(requestTable.getByRole("cell", { name: "Compte à réenrôler", exact: true })).toBeVisible();
  await expect(requestTable.getByRole("cell", {
    name: "Administratrice demandeuse",
  })).toBeVisible();
  await expect(requestTable.getByRole("cell", { name: "MFA-2026-0042" })).toBeVisible();
  await expect(page.getByText(/Vérification hors bande requise/)).toBeVisible();
  const approveButton = page.getByRole("button", {
    name: "Approuver la récupération MFA de Compte à réenrôler",
  });
  await approveButton.click();
  await page.locator("#mfa-recovery-approval-password").fill("StrongPassword123!");
  await page.locator("#mfa-recovery-approval-code").fill("123456");
  await page.locator("#mfa-recovery-approval-reference").fill("MFA-2026-0042");
  page.once("dialog", (dialog) => dialog.accept());
  const approvalPromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && /\/api\/v1\/auth\/mfa\/recovery-requests\/[^/]+\/approve$/.test(new URL(response.url()).pathname)
  ));
  await page.locator("#mfa-recovery-approval-form button[type=submit]").click();
  const approvalResponse = await approvalPromise;
  expect(approvalResponse.status()).toBe(200);
  await expect(page.getByRole("status").filter({ hasText: "Le facteur MFA a été réinitialisé" })).toBeVisible();
  expect(recoveryRequests).toEqual(["GET", "GET"]);
});

test("masque la file de récupération MFA et n’envoie pas de requête sans permission", async ({ page }) => {
  const recoveryRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/auth/mfa/recovery-requests")) {
      recoveryRequests.push(request.method());
    }
  });

  await signIn(page, "stock@example.test");

  await expect(page.getByRole("link", { name: "Récupérations MFA", exact: true })).toHaveCount(0);
  expect(recoveryRequests).toEqual([]);
});

test("consulte son identité et ses permissions effectives via auth:read", async ({ page }) => {
  const principalRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/auth/me")) {
      principalRequests.push(request.method());
    }
  });
  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/auth/me")
  ));

  await signIn(page, "stock@example.test");
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  const principal = await response.json();
  expect(principal.roles).toEqual(["STOCK_VIEWER"]);
  expect(principal.permissions).toContain("auth:read");
  expect(principal.authenticationMethod).toBe("password");

  await expect(page.getByRole("link", { name: "Mon accès", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Mon accès", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Mon accès", level: 2 })).toBeVisible();
  await expect(page.locator("#main-content")
    .getByText("Lecteur de démonstration", { exact: true })).toBeVisible();
  await expect(page.getByRole("list", { name: "Rôles effectifs" })
    .getByText("STOCK_VIEWER", { exact: true })).toBeVisible();
  await expect(page.getByRole("list", { name: "Permissions effectives" })
    .getByText("auth:read", { exact: true })).toBeVisible();
  expect(principalRequests).toEqual(["GET"]);
});

test("masque Mon accès et n’envoie aucune requête sans auth:read", async ({ page }) => {
  const principalRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/auth/me")) {
      principalRequests.push(request.method());
    }
  });

  await signIn(page, "finance@example.test");

  await expect(page.getByRole("link", { name: "Mon accès", exact: true })).toHaveCount(0);
  expect(principalRequests).toEqual([]);
});

test("crée un utilisateur avec le rôle contractuel et efface le mot de passe du formulaire", async ({ page }) => {
  let submittedUser;
  const userMutations = [];
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().endsWith("/api/v1/auth/users")) {
      userMutations.push(request);
      submittedUser = request.postDataJSON();
    }
  });
  await signIn(page, "user-admin@example.test");
  await expect(page.getByRole("link", { name: "Créer un utilisateur", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Créer un utilisateur", exact: true }).click();
  await page.getByLabel("Adresse e-mail").fill("nouvel.agent@example.test");
  await page.getByLabel("Nom affiché").fill("Nouvel agent");
  await page.locator("#provision-user-role").selectOption("STOCK_MANAGER");
  await page.getByLabel("Mot de passe initial").fill("StrongInitialPassword123!");
  await page.getByLabel("Confirmer le mot de passe").fill("DifferentInitialPassword123!");
  await page.getByRole("button", { name: "Créer le compte" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Les deux mots de passe ne correspondent pas" })).toBeVisible();
  expect(userMutations).toHaveLength(0);
  await page.getByLabel("Confirmer le mot de passe").fill("StrongInitialPassword123!");
  const createResponse = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/auth/users")
  ));
  await page.getByRole("button", { name: "Créer le compte" }).click();
  const response = await createResponse;
  expect(response.status()).toBe(201);
  expect(await response.json()).not.toHaveProperty("password");
  expect(submittedUser).toEqual({
    email: "nouvel.agent@example.test",
    displayName: "Nouvel agent",
    role: "STOCK_MANAGER",
    password: "StrongInitialPassword123!",
  });
  expect(userMutations).toHaveLength(1);
  await expect(page.getByRole("alert").filter({ hasText: "Utilisateur créé" })).toContainText("STOCK_MANAGER");
  await expect(page.locator("#provision-user-password")).toHaveValue("");
  await expect(page.locator("#provision-user-password-confirm")).toHaveValue("");
  await expect(page.getByRole("region", { name: "Mot de passe initial — affichage temporaire" }))
    .toContainText("StrongInitialPassword123!");
  await page.getByRole("button", { name: "Effacer le mot de passe initial" }).click();
  await expect(page.getByText("StrongInitialPassword123!", { exact: true })).toHaveCount(0);
});

test("masque le provisionnement utilisateur sans users:create", async ({ page }) => {
  const userMutations = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/auth/users")) userMutations.push(request.method());
  });
  await signIn(page, "stock@example.test");
  await expect(page.getByRole("link", { name: "Créer un utilisateur", exact: true })).toHaveCount(0);
  expect(userMutations).toEqual([]);
});

test("consulte le répertoire utilisateurs paginé sous users:read", async ({ page }) => {
  const directoryRequests = [];
  page.on("request", (request) => {
    if (request.method() === "GET" && request.url().includes("/api/v1/auth/users?")) directoryRequests.push(request.url());
  });
  await signIn(page, "user-admin@example.test");
  await expect(page.getByRole("link", { name: "Répertoire utilisateurs", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Répertoire utilisateurs", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Répertoire utilisateurs", level: 2 })).toBeVisible();
  await expect(page.getByRole("table", { name: "Utilisateurs du tenant" })).toBeVisible();
  await expect(page.getByText("31 compte(s)")).toBeVisible();
  await expect(page.getByRole("button", { name: "Suivant" })).toBeVisible();
  await page.getByRole("button", { name: "Suivant" }).click();
  await expect.poll(() => directoryRequests.length).toBeGreaterThan(1);
  expect(directoryRequests.at(-1)).toContain("page=2");
  await page.locator("#user-directory-panel input").fill("Utilisateur 1");
  await expect.poll(() => directoryRequests.at(-1)).toContain("search=Utilisateur+1");

  await page.getByRole("button", { name: "Modifier Utilisateur 1", exact: true }).click();
  await page.locator("#edit-user-name").fill("Utilisateur renommé");
  const updateResponsePromise = page.waitForResponse((response) => (
    response.request().method() === "PATCH" && response.url().includes("/api/v1/auth/users/")
  ));
  await page.getByRole("button", { name: "Enregistrer" }).click();
  const updateResponse = await updateResponsePromise;
  expect(updateResponse.status()).toBe(200);
  expect(await updateResponse.json()).toMatchObject({ display_name: "Utilisateur renommé", version: 2 });
  await expect(page.getByRole("status").filter({ hasText: "Les informations du compte ont été mises à jour." })).toBeVisible();
});

test("demande une récupération MFA depuis le répertoire avec un step-up opérateur", async ({ page }) => {
  await signIn(page, "user-admin@example.test");
  await page.getByRole("link", { name: "Répertoire utilisateurs", exact: true }).click();
  await expect(page.getByRole("table", { name: "Utilisateurs du tenant" })).toBeVisible();
  await page.getByRole("button", {
    name: "Demander une récupération MFA pour Utilisateur 1",
    exact: true,
  }).click();

  await page.locator("#mfa-recovery-request-password").fill("StrongPassword123!");
  await page.locator("#mfa-recovery-request-code").fill("ABC1-2345-6789-ABCD-EF01");
  await page.locator("#mfa-recovery-request-reference").fill("MFA-CASE-0043");
  const requestPromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && /\/api\/v1\/auth\/users\/[^/]+\/mfa\/recovery-requests$/.test(new URL(response.url()).pathname)
  ));
  await page.locator("#mfa-recovery-request-form button[type=submit]").click();
  const recoveryResponse = await requestPromise;
  expect(recoveryResponse.status()).toBe(201);
  expect(await recoveryResponse.json()).toMatchObject({ approvalRequired: true });
  await expect(page.getByRole("status").filter({ hasText: "La demande MFA est créée pour 30 minutes" })).toBeVisible();
  await expect(page.locator("#mfa-recovery-request-form")).toHaveCount(0);
});

test("émet un jeton mot de passe une fois après vérification hors bande", async ({ page }) => {
  await signIn(page, "user-admin@example.test");
  await page.getByRole("link", { name: "Répertoire utilisateurs", exact: true }).click();
  await page.getByRole("button", {
    name: "Émettre un jeton de récupération pour Utilisateur 1",
    exact: true,
  }).click();

  await page.locator("#password-recovery-issue-password").fill("StrongPassword123!");
  await page.getByLabel("J’ai vérifié l’identité de la personne hors bande.").check();
  const issuePromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/auth/users/password-recovery")
  ));
  await page.getByRole("button", { name: "Émettre le jeton", exact: true }).click();
  const issued = await issuePromise;
  expect(issued.status()).toBe(200);
  const issuedBody = await issued.json();
  expect(issuedBody.recoveryToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
  await expect(page.getByLabel("Jeton de récupération à remettre hors bande")).toHaveText(issuedBody.recoveryToken);
  await expect(page.getByText("visible une seule fois")).toBeVisible();
  await page.getByRole("button", { name: "Fermer et effacer le jeton", exact: true }).click();
  await expect(page.getByLabel("Jeton de récupération à remettre hors bande")).toHaveCount(0);
});

test("complète une récupération publique sans Bearer et conserve le MFA", async ({ page }) => {
  const recoveryToken = randomBytes(32).toString("base64url");
  await page.goto("/");
  await page.getByRole("button", { name: "Mot de passe oublié ?", exact: true }).click();
  await page.locator("#recovery-tenant-code").fill("SIGASP");
  await page.locator("#recovery-email").fill("user01@example.test");
  await page.locator("#recovery-token").fill(recoveryToken);
  await page.locator("#recovery-new-password").fill("StrongNewPassword123!");
  await page.locator("#recovery-confirm-password").fill("StrongNewPassword123!");

  const recoveryPromise = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/auth/password-recovery/complete")
  ));
  await page.getByRole("button", { name: "Changer le mot de passe", exact: true }).click();
  const recovered = await recoveryPromise;
  expect(recovered.status()).toBe(200);
  expect(recovered.request().headers().authorization).toBeUndefined();
  await expect(page.getByRole("status").filter({ hasText: "Si MFA est activé, son code reste requis." })).toBeVisible();
});

test("vérifie l’état API/PostgreSQL à la demande sans transmettre le Bearer", async ({ page }) => {
  const healthRequests = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/health")) {
      healthRequests.push({
        method: request.method(),
        authorization: request.headers().authorization,
      });
    }
  });

  await signIn(page, "finance@example.test");
  await expect(page.getByRole("link", { name: "État des services", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "État des services", exact: true }).click();
  await expect(page.getByRole("heading", { name: "État des services", level: 2 })).toBeVisible();
  expect(healthRequests).toEqual([]);

  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/health")
  ));
  await page.getByRole("button", { name: "Vérifier maintenant" }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok", database: "up", uptime: 42.5 });
  const healthValues = page.locator('dl[aria-label="État des services"] dd');
  await expect(healthValues.nth(0)).toHaveText("ok");
  await expect(healthValues.nth(1)).toHaveText("up");
  expect(healthRequests).toEqual([{ method: "GET", authorization: undefined }]);
});

test("affiche une erreur explicite quand le diagnostic de santé est indisponible", async ({ page }) => {
  await signIn(page, "finance@example.test");
  await page.getByRole("link", { name: "État des services", exact: true }).click();
  await expect(page.getByRole("heading", { name: "État des services", level: 2 })).toBeVisible();
  await page.route("**/api/v1/health", (route) => route.fulfill({
    status: 503,
    contentType: "application/json",
    body: JSON.stringify({
      statusCode: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Service unavailable",
      requestId: "health-unavailable-test",
      path: "/api/v1/health",
      timestamp: "2026-12-03T00:00:00.000Z",
    }),
  }));

  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/health")
  ));
  await page.getByRole("button", { name: "Vérifier maintenant" }).click();
  const response = await responsePromise;

  expect(response.status()).toBe(503);
  const healthSection = page.locator('section[aria-labelledby="service-health-check-title"]');
  const alert = healthSection.getByRole("alert");
  await expect(alert).toContainText("État des services indisponible");
  await expect(alert).toContainText("Le service est temporairement indisponible.");
  await expect(healthSection.locator('dl[aria-label="État des services"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Vérifier maintenant" })).toBeEnabled();
});

test("permet de vérifier l’état des services sur un petit écran via la navigation mobile", async ({ page }) => {
  await signIn(page, "finance@example.test");
  await page.setViewportSize({ width: 320, height: 800 });

  await page.getByRole("button", { name: "Ouvrir la navigation" }).click();
  const navigationDialog = page.getByRole("dialog", { name: "SIGASP" });
  await navigationDialog.getByRole("link", { name: "État des services", exact: true }).click();
  await expect(page.getByRole("heading", { name: "État des services", level: 2 })).toBeVisible();
  await expect.poll(() => page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
  )).toBe(true);

  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/health")
  ));
  await page.getByRole("button", { name: "Vérifier maintenant" }).click();
  const response = await responsePromise;

  expect(response.status()).toBe(200);
  await expect(page.locator('dl[aria-label="État des services"] dd').nth(0)).toHaveText("ok");
});

test("enregistre un mouvement Stock append-only avec clé idempotente", async ({ page }) => {
  await signIn(page);
  await page.locator('a[href="#stock"]').click();
  await page.locator("#stock-movement-product").selectOption("55555555-5555-4555-8555-555555555555");
  await page.locator("#stock-movement-location").selectOption("66666666-6666-4666-8666-666666666666");
  await page.locator("#stock-movement-direction").selectOption("IN");
  await page.locator("#stock-movement-quantity").fill("5");
  await page.locator("#stock-movement-reference").fill("E2E-STOCK-ENTRY");
  await page.locator("#stock-movement-reason").fill("Reconstitution inventaire E2E");
  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "POST" && response.url().endsWith("/api/v1/stock/movements")
  ));
  await page.getByRole("button", { name: "Enregistrer le mouvement" }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(201);
  const body = response.request().postDataJSON();
  expect(body).toMatchObject({
    productId: "55555555-5555-4555-8555-555555555555",
    locationId: "66666666-6666-4666-8666-666666666666",
    operation: "IN",
    quantity: 5,
    referenceCode: "E2E-STOCK-ENTRY",
    reason: "Reconstitution inventaire E2E",
    metadata: {},
  });
  expect(body.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
  await expect(page.getByRole("table", { name: "Journal des mouvements de stock" })
    .getByText("E2E-STOCK-ENTRY", { exact: true })).toBeVisible();
});

test("crée, modifie et désactive un produit Stock depuis le formulaire réutilisable", async ({ page }) => {
  const stockWrites = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v1/stock/") && request.method() !== "GET") {
      stockWrites.push(request.method());
    }
  });
  await signIn(page);
  await page.locator('a[href="#stock"]').click();
  await page.getByRole("button", { name: "Nouveau produit" }).click();
  await page.locator("#stock-product-sku").fill("SKU-CRUD-01");
  await page.locator("#stock-master-name").fill("Produit CRUD");
  await page.locator("#stock-product-form button[type=submit]").click();
  const row = page.getByRole("table", { name: "Catalogue des produits en stock" })
    .getByRole("row").filter({ hasText: "SKU-CRUD-01" });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Modifier" }).click();
  await page.locator("#stock-master-name").fill("Produit CRUD modifié");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(row).toContainText("Produit CRUD modifié");
  await row.getByRole("button", { name: "Désactiver" }).click();
  await page.getByRole("button", { name: "Confirmer la désactivation" }).click();
  await expect(row).toContainText("Inactif");
  expect(stockWrites).toContain("POST");
  expect(stockWrites).toContain("PATCH");
  expect(stockWrites).toContain("DELETE");
});

test("gère entrepôt et emplacement sans effacer leur historique", async ({ page }) => {
  await signIn(page);
  await page.locator('a[href="#stock"]').click();
  await page.getByRole("button", { name: "Nouvel entrepôt" }).click();
  await page.locator("#stock-warehouse-code").fill("WH-CRUD-01");
  await page.locator("#stock-master-name").fill("Entrepôt CRUD");
  await page.locator("#stock-warehouse-form button[type=submit]").click();
  const warehouseTable = page.getByRole("table", { name: "Entrepôts du stock" });
  const warehouseRow = warehouseTable.getByRole("row").filter({ hasText: "WH-CRUD-01" });
  const warehouseSection = page.locator("section").filter({ has: page.getByRole("heading", { name: "Entrepôts", exact: true }) });
  await warehouseSection.getByRole("navigation", { name: "Pagination" })
    .getByRole("button", { name: "Suivant" }).click();
  await expect(warehouseRow).toBeVisible();
  await warehouseRow.getByRole("button", { name: "Modifier" }).click();
  await page.locator("#stock-master-name").fill("Entrepôt CRUD modifié");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(warehouseRow).toContainText("Entrepôt CRUD modifié");

  await page.getByRole("button", { name: "Nouvel emplacement" }).click();
  const createdWarehouseId = await page.locator("#stock-location-warehouse option")
    .filter({ hasText: "WH-CRUD-01" }).getAttribute("value");
  expect(createdWarehouseId).toBeTruthy();
  await page.locator("#stock-location-warehouse").selectOption(createdWarehouseId);
  await page.locator("#stock-location-code").fill("LOC-CRUD-01");
  await page.locator("#stock-master-name").fill("Emplacement CRUD");
  await page.locator("#stock-location-form button[type=submit]").click();
  const locationTable = page.getByRole("table", { name: "Emplacements du stock" });
  const locationRow = locationTable.getByRole("row").filter({ hasText: "LOC-CRUD-01" });
  const locationSection = page.locator("section").filter({ has: page.getByRole("heading", { name: "Emplacements", exact: true }) });
  await locationSection.getByRole("navigation", { name: "Pagination" })
    .getByRole("button", { name: "Suivant" }).click();
  await expect(locationRow).toBeVisible();
  await locationRow.getByRole("button", { name: "Modifier" }).click();
  await page.locator("#stock-master-name").fill("Emplacement CRUD modifié");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(locationRow).toContainText("Emplacement CRUD modifié");
  await locationRow.getByRole("button", { name: "Désactiver" }).click();
  await page.getByRole("button", { name: "Confirmer la désactivation" }).click();
  await expect(locationRow).toContainText("Inactif");
  await warehouseRow.getByRole("button", { name: "Désactiver" }).click();
  await page.getByRole("button", { name: "Confirmer la désactivation" }).click();
  await expect(warehouseRow).toContainText("Inactif");
});

test("vérifie contraste et focus clavier du diagnostic de santé sur mobile", async ({ page }) => {
  await signIn(page, "finance@example.test");
  await page.setViewportSize({ width: 320, height: 800 });

  const navigationTrigger = page.getByRole("button", { name: "Ouvrir la navigation" });
  await navigationTrigger.focus();
  await page.keyboard.press("Enter");
  const navigationDialog = page.getByRole("dialog", { name: "SIGASP" });
  const healthLink = navigationDialog.getByRole("link", {
    name: "État des services",
    exact: true,
  });
  await healthLink.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "État des services", level: 2 })).toBeVisible();

  const checkButton = page.getByRole("button", { name: "Vérifier maintenant" });
  await checkButton.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(checkButton).toBeFocused();
  await expectFocusIndicator(page, "body");
  await expectTextContrast(page, [
    "#service-health .eyebrow",
    "#service-health-heading",
    "#service-health .page-lede",
    "#service-health-check-title",
    'section[aria-labelledby="service-health-check-title"] .eyebrow',
    'section[aria-labelledby="service-health-check-title"] button',
    'dl[aria-label="État des services"] dt',
    'dl[aria-label="État des services"] dd',
  ]);

  const responsePromise = page.waitForResponse((response) => (
    response.request().method() === "GET"
    && response.url().endsWith("/api/v1/health")
  ));
  await page.keyboard.press("Enter");
  const response = await responsePromise;

  expect(response.status()).toBe(200);
  await expect(page.locator('dl[aria-label="État des services"] dd').nth(0)).toHaveText("ok");
});


test("creates workflow definition, instance and assignment", async ({ page }) => {
  await signIn(page, "workflow-manager@example.test");
  await page.getByRole("link", { name: "Workflow" }).click();
  const commands = page.locator("article").filter({ has: page.getByRole("heading", { name: "Commandes Workflow" }) });
  await commands.getByRole("button").nth(0).click();
  await page.locator("#workflow-definition-code").fill("WEB_APPROVAL");
  await page.locator("#workflow-definition-name").fill("Approbation Web");
  await page.locator("#workflow-definition-subject").fill("ASSET_APPROVAL");
  await page.locator("#workflow-definition-initial").fill("draft");
  await page.locator("#workflow-edge-to-0").fill("approved");
  const definitionResponse = page.waitForResponse((response) => response.request().method() === "POST" && response.url().endsWith("/api/v1/workflows/definitions"));
  await page.locator("#workflow-definition-form button[type=submit]").click();
  expect((await definitionResponse).status()).toBe(201);

  await commands.getByRole("button").nth(1).click();
  await page.locator("#workflow-instance-definition").selectOption("40404040-4040-4040-8040-404040404040");
  await page.locator("#workflow-instance-subject").fill("43434343-4343-4343-8343-434343434343");
  const instanceResponse = page.waitForResponse((response) => response.request().method() === "POST" && response.url().endsWith("/api/v1/workflows/instances"));
  await page.locator("#workflow-instance-form button[type=submit]").click();
  expect((await instanceResponse).status()).toBe(201);

  const detail = page.locator(".surface-card").last();
  await expect(detail.locator("#workflow-assignment-form")).toHaveCount(0);
  await detail.getByRole("button").last().click();
  await detail.locator("#workflow-assignee-id").selectOption("45454545-4545-4545-8545-454545454545");
  await detail.locator("#workflow-assignment-reason").fill("Assign workflow task");
  const assignmentResponse = page.waitForResponse((response) => response.request().method() === "POST" && /\/api\/v1\/workflows\/instances\/[^/]+\/assignments$/.test(new URL(response.url()).pathname));
  await detail.locator("#workflow-assignment-form button[type=submit]").click();
  expect((await assignmentResponse).status()).toBe(201);
  await expect(detail.locator("#workflow-assignment-form")).toHaveCount(0);
});


test("creates immutable finance account and balanced journal from the Web", async ({ page }) => {
  await signIn(page, "finance-manager@example.test");
  await page.getByRole("link", { name: "Finance" }).click();
  await page.getByRole("button", { name: "Ajouter un compte" }).click();
  await page.locator("#finance-account-code-new").fill("WEB-EXPENSE");
  await page.locator("#finance-account-name-new").fill("Web expense");
  const accountResponse = page.waitForResponse((response) => response.request().method() === "POST" && response.url().endsWith("/api/v1/finance/accounts"));
  await page.locator("#finance-account-create-form button[type=submit]").click();
  expect((await accountResponse).status()).toBe(201);

  const journals = page.locator('section[aria-labelledby="finance-journals-title"]');
  await journals.locator("button.button--primary").click();
  await page.locator("#finance-journal-entry-description").fill("Balanced web journal");
  await page.locator("#finance-journal-account-0").selectOption("21212121-2121-4121-8121-212121212121");
  await page.locator("#finance-journal-debit-0").fill("125.50");
  await page.locator("#finance-journal-account-1").selectOption("20202020-2020-4020-8020-202020202020");
  await page.locator("#finance-journal-credit-1").fill("125.50");
  const journalRequest = page.waitForRequest((request) => request.method() === "POST" && request.url().endsWith("/api/v1/finance/journals"));
  await page.locator("#finance-journal-entry-form button[type=submit]").click();
  const request = await journalRequest;
  expect(JSON.parse(request.postData()).lines.map((line) => [line.debit, line.credit])).toEqual([["125.50", "0.00"], ["0.00", "125.50"]]);
});

test("synchronise un lot Offline valide avec une séquence contiguë", async ({ page }) => {
  await signIn(page, "offline@example.test");
  await page.getByRole("link", { name: "Synchronisation hors ligne" }).click();
  await page.getByRole("button", { name: "Générer un gabarit" }).click();
  const editor = page.locator("#offline-sync-json");
  const batch = JSON.parse(await editor.inputValue());
  expect(batch.operations[0].sequence).toBe(2);
  batch.operations[0].payload = {
    productId: "77777777-7777-4777-8777-777777777777",
    operation: "IN",
    quantity: 1,
    reason: "Réception synchronisée depuis le terminal",
  };
  batch.operations[0].sequence = 3;
  await editor.fill(JSON.stringify(batch, null, 2));
  await page.getByRole("button", { name: "Synchroniser le lot" }).click();
  await expect(page.getByText(/Les séquences doivent être contiguës/)).toBeVisible();
  batch.operations[0].sequence = 2;
  await editor.fill(JSON.stringify(batch, null, 2));
  const syncResponse = page.waitForResponse((response) => (
    response.request().method() === "POST"
    && response.url().endsWith("/api/v1/offline/sync")
  ));
  await page.getByRole("button", { name: "Synchroniser le lot" }).click();
  expect((await syncResponse).status()).toBe(201);
  await expect(page.getByText("Résultat du lot · completed · 1/1 terminales")).toBeVisible();
  await expect(editor).toBeDisabled();
  await expect(page.getByRole("button", { name: "Préparer un nouveau lot" })).toBeVisible();
});
