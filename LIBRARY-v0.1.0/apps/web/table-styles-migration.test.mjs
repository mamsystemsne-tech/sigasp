import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Gull table style gallery has a distinct protected route without invented rows", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/tables.html"), "utf8");
  const component = await readFile(path.join(root, "components/tables/TableStylesPage.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/tables/styles/page.js"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const protectedLayout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /<h1>Table<\/h1>/);
  for (const heading of ["Basic Table", "Striped rows", "Light Bordered Table", "Light Hoverable Table", "Light Small Table", "Light Responsive Table", "Dark Table With Caption"]) {
    assert.ok(source.includes(heading), `source is missing variant ${heading}`);
    assert.ok(component.includes(heading), `target is missing variant ${heading}`);
  }
  assert.match(component, /Aucune donnée à afficher/);
  assert.match(component, /<caption/);
  assert.match(component, /scope="col"/);
  assert.match(component, /overflow-x-auto/);
  assert.doesNotMatch(component, /Alice|Iphone|Watch|\$[0-9]/i);
  assert.match(page, /TableStylesPage/);
  assert.match(shell, /href: "\/tables\/styles"/);
  assert.match(protectedLayout, /getRequestSessionUser/);

  const route = matrix.routes.find((entry) => entry.source_route === "/tables/styles");
  assert.equal(route.target_reference, "apps/web/app/(protected)/tables/styles/page.js");
  assert.equal(route.source_reference, "TEMPLATE/gull/html/src/tables.html");
  assert.equal(route.status, "ui-structure-migrated-validation-pending");
});
