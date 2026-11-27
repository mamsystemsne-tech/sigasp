import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("search results search known LIBRARY destinations, not fabricated external records", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/search-result.html"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/search/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/search/SearchResultsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /Search Result/);
  assert.match(source, /Vue\.js/);
  assert.match(source, /16,789 result/);
  assert.match(page, /SearchResultsPage/);
  assert.match(component, /const destinations = \[/);
  assert.match(component, /normalize\(`\$\{item\.title\} \$\{item\.href\} \$\{item\.description\}`\)/);
  assert.match(component, /aria-live="polite"/);
  assert.match(component, /href: "\/calendar"/);
  assert.match(component, /href: "\/contacts"/);
  assert.match(component, /Elle ne recherche pas dans les données métier/);
  assert.doesNotMatch(component, /Vue\.js|16,789|lorem ipsum/i);
  assert.match(shell, /href: "\/search"/);

  const route = matrix.routes.find((item) => item.source_route === "/search-result");
  assert.ok(route);
  assert.equal(route.target_route, "/search");
  assert.equal(route.status, "ui-structure-migrated-validation-pending");
});
