import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("editor migration preserves three editable variants without importing Gull or Quill", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/editor.html"), "utf8");
  const sourceScript = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/quill.script.js"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/editor/page.js"), "utf8");
  const component = await readFile(path.join(root, "components/editor/RichTextEditorsPage.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  for (const variant of ["snow-editor", "bubble-editor", "full-editor"]) assert.ok(source.includes(variant));
  assert.equal((sourceScript.match(/new Quill\(/g) ?? []).length, 3);
  assert.match(component, /contentEditable/);
  assert.match(component, /document\.execCommand/);
  for (const command of ["superscript", "subscript", "outdent", "indent"]) {
    assert.ok(component.includes(`\"${command}\"`), `missing local editor command: ${command}`);
  }
  assert.match(component, /getData\("text\/plain"\)/);
  assert.match(component, /n’est ni enregistré ni envoyé/);
  assert.doesNotMatch(component, /Quill|dangerouslySetInnerHTML|localStorage|iframe/);
  assert.match(page, /RichTextEditorsPage/);
  assert.match(shell, /href: "\/editor"/);

  const route = matrix.routes.find((item) => item.source_route === "/editor");
  assert.ok(route);
  assert.equal(route.target_route, "/editor");
  assert.equal(route.status, "ui-structure-migrated-validation-pending");
});
