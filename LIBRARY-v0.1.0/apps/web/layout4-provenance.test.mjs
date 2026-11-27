import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("layout4 vertical full sidebar sources trace to existing routes and the wide target shell", async () => {
  const folder = path.join(projectRoot, "TEMPLATE/gull/html/src/layout4");
  const files = (await readdir(folder)).filter((file) => file.endsWith(".html"));
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const references = new Set(matrix.routes.flatMap((route) => [route.source_reference, ...(route.additional_source_references ?? [])]
    .filter(Boolean).flatMap((entry) => entry.split("; "))));
  const source = await readFile(path.join(folder, "blank.html"), "utf8");
  const styles = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/styles/sass/globals/layouts/vertical-navbar/_sidebar.scss"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");

  assert.equal(files.length, 93);
  for (const file of files) assert.ok(references.has(`TEMPLATE/gull/html/src/layout4/${file}`), `unmapped layout4 source: ${file}`);
  assert.match(source, /layout-sidebar-vertical sidebar-full/);
  assert.match(source, /layout-sidebar-vertical\.min\.js/);
  assert.match(styles, /\.app-admin-wrap\.sidebar-full[\s\S]*?\.sidebar-panel\s*\{\s*width:\s*240px;\s*left:\s*0px;/);
  assert.match(shell, /w-\[260px\]/);
  assert.equal(matrix.global_layout.source_layout_variants.some((variant) => variant.includes("layout4")), true);
});
