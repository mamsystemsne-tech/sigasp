import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Form layouts route follows Gull layout variants without collecting credentials", async () => {
  const [largeSource, compactSource] = await Promise.all(["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"].map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/form-layouts/form-layouts.component.html`),
    "utf8",
  )));
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/form.layouts.html"), "utf8");
  const multiColumnSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/multi-column-forms.html"), "utf8");
  const actionBarSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/basic-action-bar.html"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/forms/layouts/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/forms/FormLayoutsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.equal(largeSource, compactSource, "Angular form-layout templates should match across editions");
  for (const [sourceSection, migratedSection] of [
    ["Horizontal Layout", "Disposition horizontale"],
    ["Verticle Layout", "Disposition verticale"],
    ["Left Label Alignment", "Libellés alignés à gauche"],
    ["Form Inside Dropdown", "Formulaire dans un panneau déroulant"],
  ]) {
    assert.ok(largeSource.includes(sourceSection), `missing Angular Gull layout section: ${sourceSection}`);
    assert.ok(source.includes(sourceSection), `missing Gull layout section: ${sourceSection}`);
    assert.ok(component.includes(migratedSection), `missing migrated layout section: ${migratedSection}`);
  }
  for (const [sourceControl, migratedControl] of [
    ["First radio", "Première option"],
    ["Second radio", "Deuxième option"],
    ["Third disabled radio", "Troisième option désactivée"],
    ["Example checkbox", "Exemple de case à cocher"],
  ]) {
    assert.ok(largeSource.includes(sourceControl), `missing Angular Gull control: ${sourceControl}`);
    assert.ok(source.includes(sourceControl), `missing Gull control: ${sourceControl}`);
    assert.ok(component.includes(migratedControl), `missing localized control: ${migratedControl}`);
  }
  assert.match(largeSource, /type="password"/);
  assert.match(page, /FormLayoutsPage/);
  assert.match(component, /aria-expanded=\{isOpen\}/);
  assert.match(component, /aria-live="polite"/);
  assert.match(component, /aucune donnée n’a été envoyée ni enregistrée/i);
  assert.doesNotMatch(component, /type="password"|type='password'|fetch\(|FormData|action=/i);
  assert.match(component, /onSubmit=\{\(event\) => \{/);
  assert.match(component, /event\.preventDefault\(\)/);
  assert.match(multiColumnSource, /<h1>Multi Column Forms<\/h1>/);
  for (const [sourceSection, targetSection] of [
    ["2 Columns Form Layout", "Disposition sur deux colonnes"],
    ["2 Columns Horizontal Form Layout", "Disposition horizontale sur deux colonnes"],
    ["3 Columns Form Layout", "Disposition sur trois colonnes"],
    ["3 Columns Horizontal Form Layout", "Disposition horizontale sur trois colonnes"],
  ]) {
    assert.ok(multiColumnSource.includes(sourceSection), `missing Gull multi-column section: ${sourceSection}`);
    assert.ok(component.includes(targetSection), `missing migrated multi-column section: ${targetSection}`);
  }
  assert.match(component, /sm:grid-cols-2 lg:grid-cols-3/);
  assert.match(actionBarSource, /<h1>Basic Action Bar<\/h1>/);
  for (const [sourceSection, targetSection] of [
    ["Default Action Bar", "Barre d’action standard"],
    ["No Layout", "Sans barre décorée"],
    ["Right Action Bar", "Actions alignées à droite"],
    ["Solid Bar", "Pied de formulaire coloré"],
    ["Multiple Buttons", "Actions multiples"],
    ["Top & Bottom Actions Bars", "Actions en haut et en bas"],
  ]) {
    assert.ok(actionBarSource.includes(sourceSection), `missing Gull action bar variant: ${sourceSection}`);
    assert.ok(component.includes(targetSection), `missing migrated action bar variant: ${targetSection}`);
  }
  assert.match(shell, /label: "Dispositions de formulaires", href: "\/forms\/layouts", icon: Grid2X2, migrated: true/);

  const route = matrix.routes.find((item) => item.source_route === "/forms/layouts");
  assert.match(route.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/form-layouts\/form-layouts.component.html/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/form-layouts\/form-layouts.component.html/);
  assert.match(route.source_reference, /TEMPLATE\/gull\/html\/src\/form.layouts.html/);
  assert.ok(route.additional_source_references?.includes("TEMPLATE/gull/html/src/multi-column-forms.html"));
  assert.ok(route.additional_source_references?.includes("TEMPLATE/gull/html/src/basic-action-bar.html"));
  assert.equal(route.target_reference, "apps/web/app/(protected)/forms/layouts/page.js");
  assert.match(route.status, /migrated/);
});

test("Form layouts route is protected by the server-side application layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
