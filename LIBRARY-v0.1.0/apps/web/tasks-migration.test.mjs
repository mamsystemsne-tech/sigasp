import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { taskCreateSchema, taskListQuerySchema, taskPatchSchema } from "./lib/tasks/validation.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(root, "../..");

test("task validation applies safe defaults and rejects untrusted or unknown fields", () => {
  assert.deepEqual(taskCreateSchema.parse({ description: "  Lire le chapitre  " }), {
    description: "Lire le chapitre", priority: "NORMAL", status: "OPEN",
  });
  assert.equal(taskCreateSchema.safeParse({ description: " " }).success, false);
  assert.equal(taskCreateSchema.safeParse({ description: "x".repeat(501) }).success, false);
  assert.equal(taskCreateSchema.safeParse({ description: "Tâche", ownerId: "other-user" }).success, false);
  assert.equal(taskPatchSchema.safeParse({}).success, false);
  assert.equal(taskPatchSchema.safeParse({ status: "ROOT" }).success, false);
  assert.deepEqual(taskPatchSchema.parse({ description: "  Relire le chapitre  " }), { description: "Relire le chapitre" });
  assert.equal(taskPatchSchema.safeParse({ description: " " }).success, false);
  assert.equal(taskPatchSchema.safeParse({ description: "x".repeat(501) }).success, false);
  assert.deepEqual(taskListQuerySchema.parse({}), { q: "", limit: 25, offset: 0 });
});

test("Gull task list maps to owner-scoped persistent task controls", async () => {
  const source = await readFile(path.join(project, "TEMPLATE/gull/html/src/task-manager-list.html"), "utf8");
  const layoutSources = await Promise.all([1, 2, 3, 4].map((layout) => readFile(path.join(project, `TEMPLATE/gull/html/src/layout${layout}/task-manager-list.html`), "utf8")));
  const script = await readFile(path.join(project, "TEMPLATE/gull/html/src/assets/js/task-manager-list.js"), "utf8");
  const schema = await readFile(path.join(root, "prisma/schema.prisma"), "utf8");
  const collection = await readFile(path.join(root, "app/api/tasks/route.js"), "utf8");
  const item = await readFile(path.join(root, "app/api/tasks/[id]/route.js"), "utf8");
  const page = await readFile(path.join(root, "components/tasks/TaskListPage.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((entry) => entry.source_route === "/task-manager/list");

  for (const label of ["Task Description", "Priority", "Latest Update", "Status", "Assigned Users"]) assert.ok(source.includes(label));
  for (const variant of [source, ...layoutSources]) {
    assert.match(variant, /Show:/);
    for (const size of [15, 25, 50, 75, 100]) assert.match(variant, new RegExp(`value=\"${size}\"`));
  }
  assert.match(script, /filterNames/);
  assert.match(schema, /model Task \{/);
  assert.match(schema, /owner\s+User\s+@relation\(fields: \[ownerId\], references: \[id\], onDelete: Cascade\)/);
  for (const handler of [collection, item]) {
    assert.match(handler, /getRequestSessionUser/);
    assert.match(handler, /ownerId: user\.id/);
    assert.match(handler, /hasTrustedOrigin/);
  }
  assert.match(item, /updateMany\(\{ where: \{ id, ownerId: user\.id \}/);
  assert.match(item, /deleteMany\(\{ where: \{ id, ownerId: user\.id \}/);
  assert.match(page, /\/api\/tasks/);
  assert.match(page, /aria-label=\{`Statut pour/);
  assert.match(page, /Modifier la description/);
  assert.match(page, /saveDescription\(event, item\.id\)/);
  assert.match(page, /updateTask\(id, \{ description: descriptionValue \}\)/);
  assert.match(page, /id="task-page-size"/);
  assert.match(page, /params\.set\("limit", String\(pageSize\)\)/);
  assert.match(page, /params\.set\("offset", String\(page \* pageSize\)\)/);
  assert.match(page, /slice\(0, pageSize\)/);
  assert.match(source, /Showing 1 to 25 of 25 entries/);
  assert.match(collection, /prisma\.\$transaction\(\[/);
  assert.match(collection, /prisma\.task\.count\(\{ where \}\)/);
  assert.match(collection, /isolationLevel: "RepeatableRead"/);
  assert.match(collection, /total, hasMore/);
  assert.match(page, /Affichage de \{total === 0 \? 0 : page \* pageSize \+ 1\}/);
  assert.match(page, /Math\.min\(page \* pageSize \+ items\.length, total\)/);
  assert.match(page, /Précédent/);
  assert.equal(route.target_reference, "apps/web/app/(protected)/tasks/list/page.js");
});

test("Gull task cards use persistent data, status and priority filters", async () => {
  const source = await readFile(path.join(project, "TEMPLATE/gull/html/src/task-manager-2.html"), "utf8");
  const layoutSources = await Promise.all([1, 2, 3, 4].map((layout) => readFile(path.join(project, `TEMPLATE/gull/html/src/layout${layout}/task-manager.html`), "utf8")));
  const board = await readFile(path.join(root, "components/tasks/TaskBoardPage.jsx"), "utf8");
  const validation = await readFile(path.join(root, "lib/tasks/validation.js"), "utf8");
  const dateRange = await readFile(path.join(root, "lib/tasks/date-range.js"), "utf8");
  const api = await readFile(path.join(root, "app/api/tasks/route.js"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(project, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((entry) => entry.source_route === "/task-manager");

  assert.match(source, /By status/);
  assert.match(source, /By priority/);
  for (const variant of [source, ...layoutSources]) {
    assert.match(variant, /By date/);
    for (const option of ["Today", "Yesterday", "This week", "This month", "This year"]) assert.ok(variant.includes(option));
  }
  assert.match(board, /scope=\"ACTIVE\"|set\(\"scope\", filter\)/);
  assert.match(board, /set\(\"priority\", priority\)/);
  assert.match(board, /aria-pressed=\{filter === value\}/);
  assert.match(board, /set\("dateRange", dateRange\)/);
  assert.match(board, /task-date-panel/);
  assert.match(board, /method: \"PATCH\"/);
  assert.match(board, /Modifier la description/);
  assert.match(board, /saveDescription\(event, item\.id\)/);
  assert.match(board, /updateTask\(id, \{ description \}\)/);
  assert.match(source, /Remove/);
  assert.match(board, /method: "DELETE"/);
  assert.match(board, /deleteTask\(item\.id\)/);
  assert.match(board, /aria-label=\{`Confirmer la suppression de/);
  assert.match(board, /Tâche supprimée\./);
  assert.match(board, /href=\"\/tasks\/list\"/);
  assert.match(validation, /scope: z\.enum\(\[\"ACTIVE\", \"CLOSED\"\]\)/);
  assert.match(api, /status: \{ in:/);
  assert.match(api, /ownerId: user\.id/);
  assert.match(api, /updatedAt: getTaskUpdatedAtRange\(dateRange\)/);
  assert.match(validation, /dateRange: dateRange\.optional\(\)/);
  assert.match(dateRange, /daysSinceMonday/);
  assert.equal(route.target_reference, "apps/web/app/(protected)/tasks/board/page.js");
});
