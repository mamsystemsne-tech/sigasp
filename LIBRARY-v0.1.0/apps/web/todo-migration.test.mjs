import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("ToDo migration preserves source interactions without rendering saved text as HTML", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/todo.script.js"), "utf8");
  const component = await readFile(path.join(root, "components/todo/TodoPage.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/todo/page.js"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /localStorage\.setItem/);
  assert.match(source, /create-items/);
  assert.match(source, /\.checkbox/);
  assert.match(source, /\.remove/);
  assert.match(component, /localStorage\.getItem/);
  assert.match(component, /localStorage\.setItem/);
  assert.match(component, /function addItem/);
  assert.match(component, /function toggleItem/);
  assert.match(component, /function removeItem/);
  assert.match(component, /setStorageAvailable\(stored\.available\)/);
  assert.match(component, /window\.localStorage\.setItem\(storageKey, JSON\.stringify\(items\)\)/);
  assert.match(component, /Impossible d’enregistrer dans le stockage du navigateur/);
  assert.match(component, /role="status" className="mt-1 text-sm text-slate-600">\{storageMessage\}/);
  assert.match(component, /available: false/);
  assert.match(component, /Aucune tâche pour le moment/);
  assert.doesNotMatch(component, /innerHTML|dangerouslySetInnerHTML/);
  assert.match(page, /TodoPage/);

  const route = matrix.routes.find((item) => item.source_route === "/todo");
  assert.ok(route);
  assert.equal(route.target_route, "/todo");
  assert.equal(route.status, "ui-structure-migrated-validation-pending");
});
