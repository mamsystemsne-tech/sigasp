import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("Gull tooltip variants map to a protected accessible text-only page", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const source = await readFile(path.join(project, "TEMPLATE/gull/html/src/tooltip.html"), "utf8");
  const component = await readFile(path.join(root, "components/uikit/TooltipShowcase.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/uikits/tooltips/page.js"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const row = matrix.routes.find((item) => item.source_route === "/uikits/tooltips");
  assert.match(source, /Tooltip Options/);
  assert.match(source, /data-trigger="focus"/);
  assert.match(source, /data-delay="1000"/);
  assert.match(component, /role="tooltip"/);
  assert.match(component, /aria-describedby/);
  assert.match(component, /delayMs = 0/);
  assert.match(component, /window\.setTimeout\(\(\) => setOpen\(true\), delayMs\)/);
  assert.match(component, /\["Délai de 1 seconde", true, 1000\]/);
  assert.match(component, /Escape/);
  assert.match(component, /const \[hovered, setHovered\] = useState\(false\)/);
  assert.match(component, /const \[focused, setFocused\] = useState\(false\)/);
  assert.match(component, /if \(trigger !== "both" \|\| !focused\) hideNow\(\)/);
  assert.match(component, /if \(trigger !== "both" \|\| !hovered\) hideNow\(\)/);
  assert.doesNotMatch(component, /dangerouslySetInnerHTML|\.html\(/);
  assert.match(layout, /getRequestSessionUser/);
  assert.match(page, /TooltipShowcase/);
  assert.equal(row.target_reference, "apps/web/app/(protected)/uikits/tooltips/page.js");
  assert.equal(row.status, "ui-structure-migrated-validation-pending");
});
