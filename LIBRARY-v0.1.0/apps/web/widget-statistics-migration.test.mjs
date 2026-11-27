import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("widget statistics page preserves source categories without fictional metric values", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/widgets-statistics.html"), "utf8");
  const script = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/widgets-statistics.js"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/widgets/statistics/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/widgets/WidgetStatisticsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /Widgets Statistics/);
  for (const label of ["INCOME", "transaction", "SALES", "Comments", "Contribution", "Territory"]) assert.ok(source.includes(label));
  assert.ok(script.length > 0);
  assert.match(page, /WidgetStatisticsPage/);
  for (const label of ["Income and approvals", "Transactions and sales", "Engagement", "Service and territory"]) assert.ok(component.includes(label));
  assert.match(component, /valeurs et graphiques/);
  assert.doesNotMatch(component, /\$1000|44,909|2,750|40,894|20K/);
  assert.match(shell, /href: "\/widgets\/statistics"/);

  const route = matrix.routes.find((item) => item.source_route === "/widgets-statistics");
  assert.ok(route);
  assert.equal(route.target_route, "/widgets/statistics");
  assert.equal(route.status, "ui-structure-migrated-validation-pending");
});
