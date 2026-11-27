import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Gull RTL blank shell maps to a switchable, mirrored LIBRARY shell", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/blank-rtl.html"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const page = matrix.routes.find((route) => route.target_route === "/uikits/blank");

  assert.match(source, /<html lang="en" dir="rtl">/);
  assert.match(source, /app-admin-wrap layout-sidebar-large/);
  assert.match(shell, /data-layout-direction=\{rtl \? "rtl" : "ltr"\}/);
  assert.match(shell, /aria-pressed=\{rtl\}/);
  assert.match(shell, /fixed inset-y-0 start-0 border-e/);
  assert.match(shell, /absolute end-0 top-full/);
  assert.match(shell, /absolute start-3 top-full/);
  assert.match(shell, /border-e border-slate-100/);
  assert.match(shell, /text-start/);
  assert.doesNotMatch(shell, /\btext-left\b|\btext-right\b|\bborder-l\b|\bborder-r\b/);
  assert.match(shell, /rtl \? sidebarMode === "compact" \? "lg:pe-\[320px\]" : "lg:pe-\[260px\]"/);
  assert.match(shell, /sidebarMode === "compact" \? "lg:ps-\[320px\]" : "lg:ps-\[260px\]"/);
  assert.match(shell, /absolute end-1\.5 top-1\.5/);
  assert.match(shell, /ms-auto text-\[10px\]/);
  assert.match(shell, /w-full rounded-lg px-2 py-2 text-start/);
  assert.ok(page?.additional_source_references.includes("TEMPLATE/gull/html/src/blank-rtl.html"));
  assert.equal(page.status, "ui-structure-migrated-validation-pending");
  assert.equal(matrix.root_html_references, 100);
  assert.equal(matrix.root_html_remaining, 2);
});
