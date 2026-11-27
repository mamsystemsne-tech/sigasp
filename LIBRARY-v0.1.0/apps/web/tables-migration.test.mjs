import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("tables route follows its table references without showing demo business data", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/apps/web/app/tables/page.jsx"), "utf8");
  const gullHtml = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/datatables.html"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/tables/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/tables/DataTablesPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /Data Tables|Search|Export/i);
  assert.match(gullHtml, /<h1>Datatables<\/h1>/i);
  assert.match(gullHtml, /DataTables is a plug-in/i);
  assert.match(page, /DataTablesPage/);
  assert.match(component, /Rechercher dans le tableau/);
  assert.match(component, /disabled/);
  assert.match(component, /Export indisponible/);
  assert.match(component, /Aucune donnée à afficher/);
  assert.match(component, /Connectez une source métier/);
  assert.doesNotMatch(component, /ORD-1001|Wireless Headphone E23|Acme Corp|\$450|const rows\s*=/);
  assert.doesNotMatch(component, /useMemo|useState/);
  assert.match(shell, /label: "Tables", href: "\/tables"/);
  assert.match(shell, /migrated: true/);

  const route = matrix.routes.find((item) => item.source_route === "/tables");
  assert.ok(route);
  assert.equal(route.target_reference, "apps/web/app/(protected)/tables/page.js");
  assert.match(route.source_reference, /TEMPLATE\/gull\/html\/src\/datatables\.html/);
  assert.match(route.source_reference, /TEMPLATE\/apps\/web\/app\/tables\/page\.jsx/);
  assert.match(route.status, /migrated/);
});

test("tables route stays protected by the server-side layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});
