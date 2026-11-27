import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("widget list page maps Gull's distinct list gallery without demo records", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/widget-list.html"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/widgets/list/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/widgets/WidgetListsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /Widgets List/);
  for (const family of ["Tasks", "Authors Profit", "Latest updates", "Best sellers", "sales stats", "latest log", "recent activities", "recent notifications"]) {
    assert.ok(source.toLowerCase().includes(family.toLowerCase()), `source lacks ${family}`);
  }
  for (const family of ["Tasks", "Members", "Authors profit", "Latest updates", "Best sellers", "Sales statistics", "Latest log", "Recent activities and notifications"]) {
    assert.ok(component.includes(family), `target lacks ${family}`);
  }
  assert.match(component, /source LIBRARY correspondante/);
  assert.match(page, /WidgetListsPage/);
  assert.match(shell, /href: "\/widgets\/list"/);

  const route = matrix.routes.find((item) => item.source_route === "/widgets/list");
  assert.ok(route);
  assert.equal(route.target_route, "/widgets/list");
  assert.equal(route.status, "ui-structure-migrated-validation-pending");
});
