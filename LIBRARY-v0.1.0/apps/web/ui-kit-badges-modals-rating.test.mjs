import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

for (const route of ["badges", "modals", "rating"]) {
  test(`${route} route exists and is protected`, async () => {
    const page = await readFile(path.join(root, `app/(protected)/uikits/${route}/page.js`), "utf8");
    const component = await readFile(path.join(root, `components/uikit/${route[0].toUpperCase()}${route.slice(1)}Page.jsx`), "utf8");
    const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
    const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

    assert.match(page, /Route\s*\(\)/);
    const expectedContent = {
      badges: /Badge|id: "primary"/,
      modals: /Fenêtres de dialogue|Fenêtre de confirmation/,
      rating: /Rating|role="radiogroup"/,
    };
    assert.match(component, expectedContent[route]);
    assert.match(shell, new RegExp(`href: "/uikits/${route}"`));

    const entry = matrix.routes.find((item) => item.source_route === `/uikits/${route}`);
    assert.ok(entry, `missing ${route} in route matrix`);
    assert.equal(entry.target_reference, `apps/web/app/(protected)/uikits/${route}/page.js`);
    assert.match(entry.status, /migrated/);
  });
}

test("badges reproduce the compact and large Gull variant families without placeholder links", async () => {
  const component = await readFile(path.join(root, "components/uikit/BadgesPage.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const variants = ["primary", "secondary", "success", "danger", "warning", "info", "light", "dark"];
  const sourceReferences = [];

  for (const layout of ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"]) {
    const source = await readFile(path.join(
      projectRoot,
      `TEMPLATE/gull/${layout}/src/app/views/ui-kits/badges/badges.component.html`,
    ), "utf8");
    sourceReferences.push(`TEMPLATE/gull/${layout}/src/app/views/ui-kits/badges/badges.component.html`);
    for (const title of ["Badge outline", "Regular Badges", "Badge Pill", "Badge Pill with Padding", "Badge link"]) {
      assert.match(source, new RegExp(title));
    }
    for (const variant of variants) assert.match(source, new RegExp(`badge-${variant}`));
  }

  for (const variant of variants) assert.match(component, new RegExp(`id: "${variant}"`));
  for (const label of ["Badges contour", "Badges classiques", "Badges arrondis", "Badges avec lien", "Avertissement", "Information", "Succès"]) {
    assert.ok(component.includes(label), `missing French badge label: ${label}`);
  }
  assert.doesNotMatch(component, /Badge outline|Regular Badges|Badge Pill|Badge link|\bPrimary\b|\bSecondary\b|\bSuccess\b|\bWarning\b|\bInfo\b|\bLight\b|\bDark\b/);
  assert.match(component, /href="#badge-link-examples"/);
  assert.doesNotMatch(component, /href="#"|onClick=\{\(\) => \{\}\}/);

  const route = matrix.routes.find((item) => item.source_route === "/uikits/badges");
  assert.ok(route);
  for (const sourceReference of sourceReferences) assert.ok(route.source_reference.includes(sourceReference));
  assert.match(route.validation, /5-families-39-badges-protected-production-browser-links-6-widths/);
});

test("modals preserve Gull's four examples with accessible local-only dialog behavior", async () => {
  const component = await readFile(path.join(root, "components/uikit/ModalsPage.jsx"), "utf8");
  const htmlReference = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/modals.html"), "utf8");
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  const referenceFiles = [];

  for (const layout of layouts) {
    const directory = `TEMPLATE/gull/${layout}/src/app/views/ui-kits/modals`;
    const html = await readFile(path.join(projectRoot, `${directory}/modals.component.html`), "utf8");
    const logic = await readFile(path.join(projectRoot, `${directory}/modals.component.ts`), "utf8");
    referenceFiles.push(`TEMPLATE/gull/${layout}/src/app/views/ui-kits/modals/modals.component.html`);
    for (const label of ["Basic Modal", "Confirm Modal", "Large Content Modal", "Small Modal", "Date picker"]) {
      assert.ok(html.includes(label), `${layout} is missing ${label}`);
    }
    assert.match(logic, /size: 'sm'/);
    assert.match(logic, /centered: true/);
    assert.match(logic, /confirmResut/);
  }
  assert.match(htmlReference, /<h1>Modals<\/h1>/);
  assert.match(htmlReference, /Varying modal content/);
  assert.match(htmlReference, /data-whatever="@mdo"/);

  for (const id of ["basic", "confirm", "large", "small", "varying"]) {
    assert.match(component, new RegExp(`id: "${id}"`));
  }
  for (const variant of ["Option A", "Option B", "Option C"]) assert.match(component, new RegExp(variant));
  assert.match(component, /setModalVariant\(variant\)/);
  assert.match(component, /Choix actif : \{modalVariant\}/);
  assert.match(component, /type="date"/);
  assert.match(component, /role="dialog"/);
  assert.match(component, /aria-modal="true"/);
  assert.match(component, /aria-labelledby="modal-title"/);
  assert.match(component, /event\.key === "Escape"/);
  assert.match(component, /event\.key === "Tab"/);
  assert.match(component, /focusable\[0\]/);
  assert.match(component, /last\.focus\(\)/);
  assert.match(component, /previouslyFocused\.focus\(\)/);
  assert.match(component, /document\.body\.style\.overflow = "hidden"/);
  assert.match(component, /Fenêtre fermée\./);
  assert.match(component, /Confirmation locale effectuée/);
  assert.match(component, /Aucune donnée n’a été enregistrée/);
  assert.match(component, /confirm.*n’effectue aucune suppression/s);
  assert.match(component, /max-h-\[calc\(100dvh-1\.5rem\)\]/);
  assert.doesNotMatch(component, /fetch\(|axios|localStorage|sessionStorage/);

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((item) => item.source_route === "/uikits/modals");
  assert.ok(route);
  for (const reference of referenceFiles) assert.ok(route.source_reference.includes(reference));
  assert.match(route.validation, /4-gull-dialogs-html-reference-focus-trap-escape-backdrop-confirm-no-mutation-french-labels-targeted-tests-pass/);
  assert.match(route.validation, /shared-modal-three-neutral-content-variants/);
});

test("rating screen preserves Gull's interactive, decimal, and shared color-size demonstrations", async () => {
  const component = await readFile(path.join(root, "components/uikit/RatingPage.jsx"), "utf8");
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  const variants = [
    ["Principale", "text-violet-600", 18],
    ["Secondaire", "text-slate-600", 20],
    ["Avertissement", "text-amber-500", 22],
    ["Succès", "text-emerald-600", 24],
    ["Information", "text-cyan-600", 26],
    ["Danger", "text-rose-600", 28],
    ["Sombre", "text-slate-900", 30],
  ];

  for (const layout of layouts) {
    const directory = `TEMPLATE/gull/${layout}/src/app/views/ui-kits/rating`;
    const html = await readFile(path.join(projectRoot, `${directory}/rating.component.html`), "utf8");
    const logic = await readFile(path.join(projectRoot, `${directory}/rating.component.ts`), "utf8");
    assert.match(html, /\[\(rate\)\]="currentRate"/);
    assert.match(html, /\[\(rate\)\]="heartRating"/);
    assert.match(html, /heartRating = 1\.35/);
    assert.match(html, /heartRating = 4\.72/);
    assert.match(html, /1\.35/);
    assert.match(html, /4\.72/);
    assert.match(html, /rating-danger text-18/);
    for (const color of ["primary", "secondary", "warning", "success", "info", "danger", "dark"]) {
      assert.match(html, new RegExp(`rating-${color}`));
    }
    assert.match(html, /\[\(rate\)\]="demoRating"[\s\S]*rating-dark text-30/);
    assert.match(logic, /currentRate = 8/);
    assert.match(logic, /heartRating = 3/);
    assert.match(logic, /demoRating = 4\.4/);
  }

  for (const [name, color, size] of variants) {
    assert.match(component, new RegExp(`name: "${name}", color: "${color}", size: ${size}`));
  }
  assert.match(component, /useState\(8\)/);
  assert.match(component, /useState\(3\)/);
  assert.match(component, /useState\(4\.4\)/);
  assert.match(component, /value=\{currentRate\} max=\{10\}/);
  assert.match(component, /value - index\)\) \* 100/);
  assert.match(component, /setHeartRating\(rate\)/);
  assert.match(component, /setDemoRating/);
  assert.match(component, /aria-valuetext|role="radiogroup"/);
  assert.match(component, /toLocaleString\("fr-FR"/);
  assert.match(component, /Note : \{formatRate/);
  assert.match(component, /Notation décimale personnalisée/);
  assert.doesNotMatch(component, /Rating component|Custom decimal rating|Colors &amp; Sizes|Rate:/);
  assert.match(component, /ArrowRight/);
  assert.match(component, /ArrowLeft/);
  assert.match(component, /aria-live="polite"/);

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((item) => item.source_route === "/uikits/rating");
  assert.ok(route);
  assert.match(route.source_reference, /Gull-layout-sidebar-large/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact/);
  assert.match(route.validation, /interactive-10-star-decimal-hearts-shared-7-color-size-keyboard-six-widths/);
});

test("protected layout remains the gate for UI kit routes", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
