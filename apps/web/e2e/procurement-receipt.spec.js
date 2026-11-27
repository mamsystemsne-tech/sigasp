import { expect, test } from "@playwright/test";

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
  await page.keyboard.press("Shift+Tab");
  await expect(searchDialog.getByRole("link", { name: "Réceptions de commandes" })).toBeFocused();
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

  await expect(page.getByRole("status").filter({ has: page.getByText("REC-E2E-001") })).toBeVisible();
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
  await expect(navigationDialog.getByRole("link", { name: "Réceptions de commandes" })).toBeFocused();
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
  await signIn(page, "viewer@example.test");
  await page.getByRole("button", { name: "Consulter la commande BC-2026-001" }).click();
  await expect(page.getByText(
    "Votre compte doit posséder procurement:receipts:create pour enregistrer une réception.",
  )).toBeVisible();
  await expect(page.getByRole("heading", { name: "Enregistrer une réception" })).toHaveCount(0);
  expect(cspViolations, JSON.stringify(cspViolations)).toEqual([]);
});
