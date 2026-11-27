import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { summarizeOwnedTasks } from "./lib/dashboard/v3-tasks.js";

test("Dashboard V3 task completion counts resolved and closed tasks only", () => {
  assert.deepEqual(summarizeOwnedTasks([
    { status: "OPEN", count: 2 },
    { status: "ON_HOLD", count: 1 },
    { status: "RESOLVED", count: 1 },
    { status: "CLOSED", count: 1 },
    { status: "DUPLICATE", count: 1 },
  ]), { total: 6, completed: 2, active: 4, completionPercent: 33 });
});

test("Dashboard V3 task summary reports no ratio when there are no tasks", () => {
  assert.deepEqual(summarizeOwnedTasks([]), { total: 0, completed: 0, active: 0, completionPercent: null });
});

test("Dashboard V3 query uses the authenticated owner and groups persisted tasks", async () => {
  const data = await readFile(new URL("./lib/dashboard/v3-data.js", import.meta.url), "utf8");
  const page = await readFile(new URL("./app/(protected)/dashboard/v3/page.js", import.meta.url), "utf8");
  assert.match(data, /getRequestSessionUser/);
  assert.match(data, /prisma\.task\.groupBy/);
  assert.match(data, /ownerId: user\.id/);
  assert.match(page, /getOwnedTaskSummary/);
  assert.match(page, /Taux de tâches/);
  assert.match(page, /Tâches actives/);
});

test("Dashboard V3 product panels show only the owner's two most recent catalog records", async () => {
  const data = await readFile(new URL("./lib/products/data.js", import.meta.url), "utf8");
  const page = await readFile(new URL("./app/(protected)/dashboard/v3/page.js", import.meta.url), "utf8");
  const matrix = JSON.parse(await readFile(new URL("../../docs/migration/route-matrix.json", import.meta.url), "utf8"));
  assert.match(data, /export async function getRecentOwnedProducts/);
  assert.match(data, /where: \{ ownerId: user\.id \}/);
  assert.match(data, /take: 2/);
  assert.match(page, /getRecentOwnedProducts/);
  assert.match(page, /Promise\.all/);
  assert.match(page, /Produits recents/);
  assert.match(page, /Catalogue produits/);
  assert.match(page, /product\.stockStatus/);
  assert.doesNotMatch(page, /price|best seller|meilleures ventes/i);
  assert.equal(matrix.routes.find((route) => route.source_route === "/dashboard/v3").status, "migrated-partial-owner-scoped-task-and-product-data-other-metrics-pending");
});
