import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("Gull FAQ structure has search and disclosure behavior without invented policy", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const source = await readFile(path.join(project, "TEMPLATE/gull/html/src/faq.html"), "utf8");
  const component = await readFile(path.join(root, "components/uikit/FaqShowcase.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/uikits/faq/page.js"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const row = matrix.routes.find((item) => item.source_route === "/uikits/faq");
  assert.match(source, /Do you have any questions/);
  assert.match(source, /accordion-item-icon-right-3/);
  assert.match(component, /type="search"/);
  assert.match(component, /<details/);
  assert.match(component, /base de connaissances approuvée/);
  assert.match(component, /pas une documentation produit validée/);
  assert.match(layout, /getRequestSessionUser/);
  assert.match(page, /FaqShowcase/);
  assert.equal(row.status, "ui-structure-migrated-validation-pending");
});
