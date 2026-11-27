import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Basic forms route reflects Gull controls without collecting payment data", async () => {
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  const [largeSource, compactSource] = await Promise.all(layouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/basic-form/basic-form.component.html`),
    "utf8",
  )));
  const [largeLogic, compactLogic] = await Promise.all(layouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/basic-form/basic-form.component.ts`),
    "utf8",
  )));
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/form.basic.html"), "utf8");
  const defaultSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/default-form.html"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/forms/basic/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/forms/BasicFormsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.equal(largeSource, compactSource, "Angular form templates should match across editions");
  assert.equal(largeLogic, compactLogic, "Angular form controllers should match across editions");
  for (const [sourceTitle, migratedTitle] of [
    ["Form Inputs", "Champs de formulaire"],
    ["Form Inputs Rounded", "Champs arrondis"],
    ["Switch", "Interrupteurs"],
    ["Checkbox Default", "Cases à cocher"],
    ["Checkbox Outline", "Cases à cocher contour"],
    ["Radio Button", "Boutons radio"],
  ]) {
    assert.ok(largeSource.includes(sourceTitle), `missing Angular Gull source section: ${sourceTitle}`);
    assert.ok(source.includes(sourceTitle), `missing Gull source section: ${sourceTitle}`);
    assert.ok(component.includes(migratedTitle), `missing localized section: ${migratedTitle}`);
  }
  for (const field of ["First name", "Last name", "Email address", "Phone", "Website", "Birth date"]) {
    assert.ok(largeSource.includes(field), `missing Angular Gull source field: ${field}`);
    assert.ok(source.includes(field), `missing Gull source field: ${field}`);
  }
  assert.match(largeLogic, /toastr\.success\('Profile updated\.'/);
  assert.match(page, /BasicFormsPage/);
  assert.match(component, /role="switch"/);
  assert.match(component, /aria-live="polite"/);
  assert.match(component, /invalidField\.reportValidity\(\)/);
  assert.match(component, /type="button"/);
  assert.match(defaultSource, /<h1>Default Form<\/h1>/);
  for (const [sourceSection, targetSection] of [
    ["Basic Form Layout", "Disposition simple"],
    ["Horizontal Form Layout", "Disposition horizontale"],
    ["Section Separator", "Disposition avec séparateur"],
    ["Communication:", "Préférences de communication"],
  ]) {
    assert.ok(defaultSource.includes(sourceSection), `missing Gull default form section: ${sourceSection}`);
    assert.ok(component.includes(targetSection), `missing localized default form section: ${targetSection}`);
  }
  assert.match(component, /Aucune donnée n’a été envoyée ni enregistrée/);
  assert.match(component, /champ de carte bancaire de la référence Gull est volontairement omis/);
  assert.doesNotMatch(component, /type=["']password|type=["']hidden|name=["'](?:card|credit)/i);
  assert.match(shell, /label: "Formulaires", href: "\/forms\/basic", icon: ClipboardList, migrated: true/);

  const route = matrix.routes.find((item) => item.source_route === "/forms/basic");
  assert.match(route.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/basic-form\/basic-form\.component\.html/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/basic-form\/basic-form\.component\.html/);
  assert.match(route.source_reference, /TEMPLATE\/gull\/html\/src\/form\.basic\.html/);
  assert.ok(route.additional_source_references?.includes("TEMPLATE/gull/html/src/default-form.html"));
  assert.equal(route.target_reference, "apps/web/app/(protected)/forms/basic/page.js");
  assert.match(route.status, /migrated/);
});

test("Basic forms route relies on the shared server-side authentication layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
