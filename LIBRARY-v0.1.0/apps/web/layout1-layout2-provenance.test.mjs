import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("layout1 and layout2 HTML pages trace to existing large and compact LIBRARY shells", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const references = new Set(matrix.routes.flatMap((route) => [route.source_reference, ...(route.additional_source_references ?? [])]
    .filter(Boolean).flatMap((entry) => entry.split("; "))));
  const large = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/layout1/blank.html"), "utf8");
  const compact = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/layout2/blank.html"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");

  for (const layout of ["layout1", "layout2"]) {
    const folder = path.join(projectRoot, `TEMPLATE/gull/html/src/${layout}`);
    const files = (await readdir(folder)).filter((file) => file.endsWith(".html"));
    assert.equal(files.length, 93);
    for (const file of files) assert.ok(references.has(`TEMPLATE/gull/html/src/${layout}/${file}`), `unmapped ${layout} source: ${file}`);
  }
  assert.match(large, /layout-sidebar-large/);
  assert.match(compact, /layout-sidebar-compact/);
  assert.match(shell, /w-\[260px\]/);
  assert.match(shell, /w-\[320px\]/);
  assert.ok(matrix.global_layout.source_layout_variants.some((variant) => variant.includes("layout1")));
  assert.ok(matrix.global_layout.source_layout_variants.some((variant) => variant.includes("layout2")));
});
