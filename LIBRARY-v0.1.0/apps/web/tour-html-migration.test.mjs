import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("Gull tour becomes a local protected three-step guide", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const source = await readFile(path.join(project, "TEMPLATE/gull/html/src/tour.html"), "utf8");
  const component = await readFile(path.join(root, "components/uikit/TourShowcase.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/uikits/tour/page.js"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const row = matrix.routes.find((item) => item.source_route === "/uikits/tour");
  assert.match(source, /hopscotch\.startTour/);
  assert.match(component, /setStep/);
  assert.match(component, /Étape/);
  assert.match(component, /Terminer/);
  assert.match(component, /event\.key === "Escape"/);
  assert.match(component, /stepRefs\.current\[step\]\?\.focus\(\)/);
  assert.match(component, /if \(wasActive\.current\) startButtonRef\.current\?\.focus\(\)/);
  assert.doesNotMatch(component, /hopscotch|TEMPLATE\//i);
  assert.match(layout, /getRequestSessionUser/);
  assert.match(page, /TourShowcase/);
  assert.equal(row.status, "ui-structure-migrated-validation-pending");
});
