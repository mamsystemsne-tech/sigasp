import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("Gull progress bar variants map to a dedicated protected accessible route", async () => {
  const source = await readFile(path.join(project, "TEMPLATE/gull/html/src/progressbar.html"), "utf8");
  const editions = ["layout1", "layout2", "layout3", "layout4"].map((layout) => path.join(project, "TEMPLATE/gull/html/src", layout, "progressbar.html"));
  for (const edition of editions) {
    const html = await readFile(edition, "utf8");
    assert.equal((html.match(/role="progressbar"/g) ?? []).length, 49);
  }
  const page = await readFile(path.join(root, "app/(protected)/uikits/progress/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/uikit/ProgressBarsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((entry) => entry.source_route === "/uikits/progress");

  assert.match(source, /<h1>Progress Bar<\/h1>/);
  assert.equal((source.match(/role="progressbar"/g) ?? []).length, 49);
  assert.match(source, /Basic Progress Bar<\/h4>[\s\S]*?aria-valuenow="0"[\s\S]*?aria-valuenow="25"/);
  assert.match(component, /aria-valuenow=\{value\}/);
  assert.match(component, /const simpleValues = \[0, 25, 50, 75, 100\]/);
  assert.match(component, /const labeledValues = \[25, 50, 75, 100\]/);
  assert.match(component, /const segments = \[[\s\S]*?\[20, "avertissement"\], \[20, "primaire"\], \[50, "danger"\][\s\S]*?\[15, "succès"\], \[25, "information"\], \[30, "avertissement"\]/);
  assert.match(component, /showLabels = false/);
  assert.match(component, /showLabels \? `\$\{value\}%` : null/);
  assert.match(component, /value > 0 \? "px-1" : "p-0"/);
  assert.match(component, /gull-progress-striped/);
  assert.match(component, /gull-progress-animated/);
  assert.match(component, /tone === "avertissement" \? "text-slate-900" : "text-white"/);
  assert.match(page, /ProgressBarsPage/);
  assert.match(shell, /href: "\/uikits\/progress"/);
  assert.match(layout, /getRequestSessionUser/);
  assert.equal(route?.target_reference, "apps/web/app/(protected)/uikits/progress/page.js");
  assert.equal(route?.status, "migrated-responsive-visual-validated-static-progress");
});
