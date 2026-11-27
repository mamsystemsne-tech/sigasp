import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("the two Gull task manager screens stay distinct and omit fake task data", async () => {
  const boardSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/task-manager-2.html"), "utf8");
  const listSource = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/task-manager-list.html"), "utf8");
  const boardScript = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/task-manager.js"), "utf8");
  const listScript = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/task-manager-list.js"), "utf8");
  const boardPage = await readFile(path.join(root, "app/(protected)/tasks/board/page.js"), "utf8");
  const listPage = await readFile(path.join(root, "app/(protected)/tasks/list/page.js"), "utf8");
  const board = await readFile(path.join(root, "components/tasks/TaskBoardPage.jsx"), "utf8");
  const list = await readFile(path.join(root, "components/tasks/TaskListPage.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(boardSource, /Task Manager/);
  assert.match(boardScript, /customToggle/);
  assert.match(board, /function DisclosurePanel/);
  assert.match(board, /aria-expanded=\{expanded\}/);
  assert.match(board, /aria-controls=\{id\}/);
  assert.match(board, /hidden=\{!expanded\}/);
  assert.equal((board.match(/<DisclosurePanel /g) ?? []).length, 5);
  assert.match(listSource, /Task Description/);
  assert.match(listSource, /Assigned Users/);
  assert.match(listScript, /filterNames/);
  assert.match(listScript, /\/\/ filterInput\.addEventListener/);
  assert.match(listScript, /_card_body\.reload\(\)/);
  assert.match(boardPage, /TaskBoardPage/);
  assert.match(listPage, /TaskListPage/);
  assert.match(board, /Aucune tâche dans cette vue/);
  assert.match(board, /Aucun membre fictif n’est ajouté/);
  assert.match(list, /Description de la tâche/);
  assert.match(list, /Aucune tâche\./);
  assert.doesNotMatch(board + list, /#23\.|Anna Strong|Will Smith|20 January, 2015/);

  for (const route of [
    ["/task-manager", "/tasks/board", "migrated-partial-owner-scoped-task-board-team-assignment-and-visual-review-pending"],
    ["/task-manager/list", "/tasks/list", "migrated-partial-owner-scoped-task-list-team-assignment-and-visual-review-pending"],
  ]) {
    const row = matrix.routes.find((item) => item.source_route === route[0]);
    assert.ok(row, `missing ${route[0]} in route matrix`);
    assert.equal(row.target_route, route[1]);
    assert.equal(row.status, route[2]);
    assert.match(row.validation, /MIG-182/);
  }
});
