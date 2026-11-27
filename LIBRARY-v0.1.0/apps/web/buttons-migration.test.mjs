import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("buttons preserve compact and large Gull variants and checkbox group behavior", async () => {
  const component = await readFile(path.join(root, "components/uikit/ButtonsPage.jsx"), "utf8");
  const htmlReference = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/buttons.html"), "utf8");
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  const colors = ["primary", "secondary", "success", "danger", "warning", "info", "light", "dark"];

  for (const layout of layouts) {
    const source = await readFile(path.join(
      projectRoot,
      `TEMPLATE/gull/${layout}/src/app/views/ui-kits/buttons/buttons.component.html`,
    ), "utf8");
    const logic = await readFile(path.join(
      projectRoot,
      `TEMPLATE/gull/${layout}/src/app/views/ui-kits/buttons/buttons.component.ts`,
    ), "utf8");

    for (const title of ["Buttons Rounded", "Buttons outline", "Button group", "Button block", "Big & Small Buttons"]) {
      assert.ok(source.includes(title), `${layout} is missing ${title}`);
    }
    for (const color of colors) assert.match(source, new RegExp(`btn-${color}`));
    assert.match(source, /Left \(pre-checked\)/);
    assert.match(logic, /left: true,\s*middle: false,\s*right: false/);
  }
  for (const title of ["Buttons Rounded", "Button group"]) assert.ok(htmlReference.includes(title));
  for (const title of ["Boutons pleins", "Boutons arrondis", "Boutons contour", "Groupe de boutons", "Boutons pleine largeur", "Boutons petits et grands"]) {
    assert.ok(component.includes(title), `missing localized buttons section: ${title}`);
  }

  for (const [id, label] of [["primary", "Primaire"], ["secondary", "Secondaire"], ["success", "Succès"], ["danger", "Danger"], ["warning", "Avertissement"], ["info", "Information"], ["light", "Clair"], ["dark", "Sombre"]]) {
    assert.ok(component.includes(`id: "${id}"`));
    assert.ok(component.includes(`label: "${label}"`));
  }
  for (const label of ["Gauche (coché par défaut)", "Centre", "Droite"]) assert.ok(component.includes(label));
  assert.match(component, /useState\(\[true, false, false\]\)/);
  assert.match(component, /type="checkbox"/);
  assert.match(component, /onChange=\{\(\) => toggleGroupOption\(index\)\}/);
  assert.match(component, /checked=\{checked\[index\]\}/);
  assert.match(component, /className="h-4 w-4 shrink-0 accent-violet-700"/);
  assert.match(component, /focus-visible:outline/);
  assert.match(component, /w-full/);
  assert.match(component, /text-xs/);
  assert.match(component, /text-base/);

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((item) => item.source_route === "/uikits/buttons");
  assert.ok(route);
  assert.match(route.source_reference, /Gull-layout-sidebar-large/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact/);
  assert.match(route.validation, /tests-113-lint-build-protected-browser-french-labels-checkbox-click-space-6-widths-no-overflow-pass/);
});
