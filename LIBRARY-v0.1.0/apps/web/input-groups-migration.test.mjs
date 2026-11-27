import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Input groups route reflects Gull addons and keeps file selection local", async () => {
  const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];
  const [largeTemplate, compactTemplate] = await Promise.all(layouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/input-groups/input-groups.component.html`),
    "utf8",
  )));
  const [largeController, compactController] = await Promise.all(layouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/forms/input-groups/input-groups.component.ts`),
    "utf8",
  )));
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/form.input.group.html"), "utf8");
  const htmlVariants = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/input-groups.html"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/forms/input-groups/page.js"), "utf8");
  const picker = await readFile(path.join(root, "components/forms/LocalFilePicker.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.equal(largeTemplate, compactTemplate, "Angular input-group templates should match across editions");
  assert.equal(largeController, compactController, "Angular input-group controllers should match across editions");
  for (const section of ["Input Group", "Basic Example", "File inputs"]) {
    assert.ok(largeTemplate.includes(section), `missing Angular Gull section: ${section}`);
    assert.ok(source.includes(section), `missing Gull section: ${section}`);
  }
  assert.ok(largeTemplate.includes("Upload"), "the Angular reference includes file upload addons");
  assert.ok(source.includes("Upload"), "the HTML reference includes file upload addons");
  for (const marker of ["@", "@example.com", "https://example.com/users/", "$", ".00"]) {
    assert.ok(largeTemplate.includes(marker), `missing Angular Gull input-group marker: ${marker}`);
    assert.ok(source.includes(marker), `missing Gull input-group marker: ${marker}`);
    assert.ok(page.includes(marker), `missing migrated input-group marker: ${marker}`);
  }
  assert.ok(largeTemplate.includes("With textarea"));
  assert.ok(source.includes("With textarea"));
  assert.match(htmlVariants, /<h1>Input Groups<\/h1>/);
  for (const section of ["Checkoxes & radio addons", "With Icons", "Button Addons", "Input Icons"]) {
    assert.ok(htmlVariants.includes(section), `missing standalone HTML group: ${section}`);
  }
  for (const marker of [
    'aria-labelledby="choice-addons-title"',
    'aria-labelledby="icon-addons-title"',
    'aria-labelledby="button-addons-title"',
    'aria-labelledby="sizes-title"',
    'aria-labelledby="input-icons-title"',
    'type="radio"',
    'type="checkbox"',
    'size="small"',
    'size="large"',
    'disabled type="button"',
    '<details className="relative min-w-36 shrink-0">',
  ]) assert.ok(page.includes(marker), `missing migrated standalone HTML feature: ${marker}`);
  assert.doesNotMatch(page, /<form\b|<form\s|onSubmit=|fetch\(|FormData|XMLHttpRequest/);
  for (const localizedMarker of ["Exemple de base", "Avec zone de texte", "Sélection de fichiers"]) {
    assert.ok(page.includes(localizedMarker), `missing localized input-group label: ${localizedMarker}`);
  }
  assert.match(page, /aria-labelledby="basic-example-title"/);
  assert.match(page, /aria-labelledby="file-inputs-title"/);
  assert.match(page, /Aucun formulaire n’est envoyé et aucun fichier n’est téléversé/);
  assert.match(picker, /type="file"/);
  assert.match(picker, /border-e border-slate-200/);
  assert.match(picker, /border-s border-slate-200/);
  assert.match(picker, /aria-describedby=\{statusId\}/);
  assert.match(picker, /Aucun téléversement effectué/);
  assert.doesNotMatch(page + picker, /fetch\(|action=|FormData|XMLHttpRequest/);
  assert.match(shell, /label: "Groupes de champs", href: "\/forms\/input-groups", icon: ListPlus, migrated: true/);

  const route = matrix.routes.find((item) => item.source_route === "/forms/input-groups");
  assert.match(route.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/input-groups\/input-groups\.component\.html/);
  assert.match(route.source_reference, /Gull-layout-sidebar-large\/src\/app\/views\/forms\/input-groups\/input-groups\.component\.ts/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/input-groups\/input-groups\.component\.html/);
  assert.match(route.source_reference, /Gull-layout-sidebar-compact\/src\/app\/views\/forms\/input-groups\/input-groups\.component\.ts/);
  assert.match(route.source_reference, /TEMPLATE\/gull\/html\/src\/form\.input\.group\.html/);
  assert.match(route.source_reference, /TEMPLATE\/gull\/html\/src\/input-groups\.html/);
  assert.equal(route.target_reference, "apps/web/app/(protected)/forms/input-groups/page.js");
  assert.match(route.status, /migrated/);
  assert.match(route.validation, /responsive-browser-validation-pending/);
});

test("Input groups route is covered by server-side authentication", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
