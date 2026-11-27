import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

for (const route of ["buttons-loading", "cards-metrics", "cards-widget", "cards-ecommerce", "loaders", "popover", "blank"]) {
  test(`${route} route is migrated and exposed in the shell`, async () => {
    const page = await readFile(path.join(root, `app/(protected)/uikits/${route}/page.js`), "utf8");
    const componentPath = path.join(root, `components/uikit/${route.split("-").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join("") || "Blank"}Page.jsx`);
    const component = await readFile(componentPath, "utf8");
    const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
    const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

    assert.match(page, /Route\s*\(\)/);
    const expectedContent = {
      "buttons-loading": /Loading|chargement/i,
      "cards-metrics": /Cartes de métriques/,
      "cards-widget": /Cartes et widgets/,
      "cards-ecommerce": /Cartes e-commerce|Cloud/i,
      loaders: /chargement|Spinner/i,
      popover: /Popover/i,
      blank: /Blank|Vide/i,
    };
    assert.match(component, expectedContent[route]);
    assert.match(shell, new RegExp(`href: "/uikits/${route}"`));

    const entry = matrix.routes.find((item) => item.source_route === `/uikits/${route}`);
    assert.ok(entry, `missing ${route} in route matrix`);
    assert.equal(entry.target_reference, `apps/web/app/(protected)/uikits/${route}/page.js`);
    assert.match(entry.status, /migrated|in-progress/);
  });
}

test("all remaining UI kit route pages stay behind the protected server layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});

test("popover migration preserves Gull placements, content, and keyboard-operable triggers", async () => {
  const component = await readFile(path.join(root, "components/uikit/PopoverPage.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];

  for (const layout of layouts) {
    const source = await readFile(path.join(
      projectRoot,
      `TEMPLATE/gull/${layout}/src/app/views/ui-kits/popover/popover.component.html`,
    ), "utf8");
    for (const label of ["Popover on top", "Popover on right", "Popover on bottom", "Popover on left"]) {
      assert.ok(source.includes(label), `${layout} is missing ${label}`);
    }
    assert.match(source, /HTML and bindings in popovers/);
    assert.match(source, /Custom and manual triggers/);
  }

  for (const label of ["Panneau en haut", "Panneau à droite", "Panneau en bas", "Panneau à gauche", "Contenu enrichi", "Ouvrir le panneau", "Fermer le panneau"]) {
    assert.ok(component.includes(label), `target is missing French label: ${label}`);
  }
  assert.doesNotMatch(component, /Popover on (top|right|bottom|left)|Quick and easy popovers|HTML and bindings|Custom and manual triggers|Hover over me|Click me|Lorem ipsum/);
  assert.match(component, /aria-expanded=\{isOpen\}/);
  assert.match(component, /event\.key === "Escape"/);
  assert.match(component, /onMouseEnter/);
  assert.match(component, /const \[hovered, setHovered\] = useState\(false\)/);
  assert.match(component, /const \[focused, setFocused\] = useState\(false\)/);
  assert.match(component, /if \(!focused\) setHoverOpen\(false\)/);
  assert.match(component, /if \(!hovered\) setHoverOpen\(false\)/);
  assert.match(component, /onClose=\{\(\) => setManualOpen\(false\)\}/);
  assert.match(component, /max-xl:left-1\/2/);
  assert.match(component, /Ce panneau illustre un contenu contextuel associé à ce placement/);
  assert.match(component, /blockquote/);

  const route = matrix.routes.find((item) => item.source_route === "/uikits/popover");
  assert.ok(route);
  assert.match(route.validation, /production-browser-authenticated-click-hover-manual-close-escape-protected-6-widths-open-no-overflow-pass/);
});

test("loading buttons preserve both Gull groups, color variants, timeout, and disabled state", async () => {
  const component = await readFile(path.join(root, "components/uikit/ButtonsLoadingPage.jsx"), "utf8");
  const laddaHtml = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/ladda.button.html"), "utf8");
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  const colorVariants = ["primary", "secondary", "success", "warning", "info", "danger", "light", "dark"];

  for (const layout of layouts) {
    const directory = `TEMPLATE/gull/${layout}/src/app/views/ui-kits/buttons-loading`;
    const page = await readFile(path.join(projectRoot, `${directory}/buttons-loading.component.html`), "utf8");
    const logic = await readFile(path.join(projectRoot, `${directory}/buttons-loading.component.ts`), "utf8");
    assert.match(page, /Gull Custom Loading Buttons/);
    assert.match(page, /Ladda Buttons/);
    assert.match(logic, /setTimeout\(\(\) => \{\s*btn\.loading = false;\s*\}, 3000\)/);
    for (const variant of colorVariants) assert.match(logic, new RegExp(`name: '${variant}'`));
  }

  for (const variant of colorVariants) assert.match(component, new RegExp(`id: "${variant}"`));
  assert.match(component, /title: "Boutons de chargement Gull"/);
  assert.match(component, /title: "Boutons Ladda"/);
  assert.match(component, /loadingLabel: "Chargement…"/);
  assert.match(component, /Lancer l’exemple/);
  assert.match(laddaHtml, /<h1>Ladda buttons<\/h1>/);
  assert.match(laddaHtml, /ladda-button/);
  assert.match(component, /setTimeout\([\s\S]*?\}, 3000\)/);
  assert.match(component, /disabled=\{isLoading\}/);
  assert.match(component, /aria-busy=\{isLoading\}/);
  assert.match(component, /clearTimeout\(timer\)/);
});
