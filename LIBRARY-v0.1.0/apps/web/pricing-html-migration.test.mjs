import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("pricing table preserves Gull layout without publishing demo prices or purchase actions", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const source = await readFile(path.join(project, "TEMPLATE/gull/html/src/pricing-table.html"), "utf8");
  const component = await readFile(path.join(root, "components/uikit/PricingShowcase.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/uikits/pricing/page.js"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const row = matrix.routes.find((item) => item.source_route === "/uikits/pricing");
  assert.match(source, /\$500/);
  assert.match(component, /tarifs et les règles commerciales de LIBRARY restent à définir/i);
  assert.match(component, /disabled/);
  assert.match(component, /scope="row"/);
  assert.doesNotMatch(component, /\$\s?\d|Purchase|fetch\(/i);
  assert.match(layout, /getRequestSessionUser/);
  assert.match(page, /PricingShowcase/);
  assert.equal(row.status, "ui-structure-migrated-validation-pending");
});
