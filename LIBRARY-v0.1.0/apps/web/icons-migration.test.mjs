import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Icons route presents a searchable Lucide catalog mapped to Gull references", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/icons.html"), "utf8");
  const featherSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/icon.feather-icon.html"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/icons/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/icons/IconCatalogPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /<h1>Icons<\/h1>/);
  assert.match(source, /i-Add-Window/);
  assert.match(featherSource, /data-feather="activity"/);
  for (const name of ["ShoppingCart", "CalendarDays", "Users", "Settings", "Search"]) {
    assert.match(component, new RegExp(`name: "${name}"`));
  }
  assert.match(component, /from "lucide-react"/);
  assert.match(component, /onChange=\{\(event\) => setQuery/);
  assert.match(component, /onChange=\{\(event\) => setCategory/);
  for (const label of ["Toutes les catégories", "Actions", "Interface", "Communication", "Autres"]) {
    assert.ok(component.includes(`${label}`), `missing localized icon category label: ${label}`);
  }
  assert.match(component, /Aucune icône ne correspond à cette recherche/);
  assert.match(component, /Catalogue statique/);
  assert.match(page, /IconCatalogPage/);
  assert.match(shell, /label: "Icônes", href: "\/icons", icon: Shapes, migrated: true/);
  assert.doesNotMatch(component, /fontawesome-free|@fortawesome|<i[^>]+class=["'][^"']*\bfa-/i);
  assert.doesNotMatch(component, /data-feather|jquery|TEMPLATE\//i);

  const route = matrix.routes.find((item) => item.source_route === "/icons");
  assert.ok(route.source_reference.includes("TEMPLATE/gull/html/src/icons.html"));
  assert.ok(route.source_reference.includes("TEMPLATE/gull/html/src/icon.feather-icon.html"));
  assert.equal(route.target_reference, "apps/web/app/(protected)/icons/page.js");
  assert.match(route.status, /migrated/);
  assert.match(route.validation, /authenticated-browser-search-category-responsive-6-widths-no-overflow-pass/);
});

test("Icons route is protected by the server-side application layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
