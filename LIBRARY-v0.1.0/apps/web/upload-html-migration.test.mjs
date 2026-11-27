import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("Gull upload examples are local-only and preserve the six reference configurations", async () => {
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const source = await readFile(path.join(project, "TEMPLATE/gull/html/src/assets/js/dropzone.script.js"), "utf8");
  const component = await readFile(path.join(root, "components/uikit/UploadShowcase.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/uikits/upload/page.js"), "utf8");
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  const row = matrix.routes.find((item) => item.source_route === "/uikits/upload");
  for (const text of ["maxFiles: 1", "maxFilesize: 1", "maxFiles: 4", "acceptedFiles: 'image/*'", "addRemoveLinks: true"]) assert.ok(source.includes(text), `missing Gull option: ${text}`);
  assert.match(source, /multipleFileUpload\s*=\s*\{[\s\S]*?maxFilesize:\s*1/);
  assert.match(component, /title="Sélection unique" multiple=\{false\} maxFiles=\{1\}/);
  assert.match(component, /title="Sélection multiple" maxSizeMb=\{1\}/);
  assert.match(component, /const selected = multiple/);
  assert.match(component, /if \(!multiple && selected\.length\) files\.forEach/);
  assert.match(component, /setMessage\(rejected\.join\(" "\)\)/);
  assert.match(component, /URL\.createObjectURL/);
  assert.match(component, /URL\.revokeObjectURL/);
  assert.match(component, /aucun envoi/);
  assert.doesNotMatch(component, /fetch\(|XMLHttpRequest|action=/);
  assert.match(layout, /getRequestSessionUser/);
  assert.match(page, /UploadShowcase/);
  assert.equal(row.status, "ui-structure-migrated-validation-pending");
});
