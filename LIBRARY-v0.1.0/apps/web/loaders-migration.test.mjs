import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");
const layouts = ["Gull-layout-sidebar-large", "Gull-layout-sidebar-compact"];

test("loader source templates match and define four eight-color spinner families", async () => {
  const sources = await Promise.all(layouts.map((layout) => readFile(
    path.join(projectRoot, `TEMPLATE/gull/${layout}/src/app/views/ui-kits/loaders/loaders.component.html`),
    "utf8",
  )));
  assert.equal(sources[0], sources[1]);
  for (const family of ["spinner-glow", "spinner", "spinner-bubble", "loader-bubble"]) {
    for (const color of ["primary", "secondary", "warning", "danger", "success", "info", "light", "dark"]) {
      assert.match(sources[0], new RegExp(`${family}-${color}`));
    }
  }
});

test("loader page renders every Gull family and color accessibly as examples", async () => {
  const component = await readFile(path.join(root, "components/uikit/LoadersPage.jsx"), "utf8");
  const css = await readFile(path.join(root, "app/globals.css"), "utf8");

  for (const family of ["glow", "ring", "orbit", "dots"]) assert.ok(component.includes(`id: "${family}"`));
  for (const color of ["primary", "secondary", "warning", "danger", "success", "info", "light", "dark"]) {
    assert.ok(component.includes(`id: "${color}"`));
    assert.ok(css.includes(`.gull-loader-${color}`));
  }
  for (const label of ["Primaire", "Secondaire", "Avertissement", "Danger", "Succès", "Information", "Clair", "Sombre"]) {
    assert.ok(component.includes(`label: "${label}"`));
  }
  assert.match(component, /aucune tâche de l’application n’est en cours/);
  assert.match(component, /aria-hidden="true"/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /gull-loader-glow/);
  assert.match(css, /gull-loader-ring/);
  assert.match(css, /gull-loader-orbit/);
  assert.match(css, /gull-loader-dots/);
});

test("loader route maps both Gull editions and stays protected", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const entry = matrix.routes.find((item) => item.source_route === "/uikits/loaders");
  assert.ok(entry);
  assert.match(entry.source_reference, /Gull-layout-sidebar-large/);
  assert.match(entry.source_reference, /Gull-layout-sidebar-compact/);
  assert.equal(entry.target_reference, "apps/web/app/(protected)/uikits/loaders/page.js");

  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
