import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("finance route follows the historical screen structure without demo amounts", async () => {
  const source = await readFile(path.join(projectRoot, "TEMPLATE/apps/web/features/finance/FinanceDashboard.jsx"), "utf8");
  const page = await readFile(path.join(root, "app/(protected)/finance/page.js"), "utf8");
  const data = await readFile(path.join(root, "lib/finance/data.js"), "utf8");
  const component = await readFile(path.join(root, "components/finance/FinanceDashboard.jsx"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /Bilan synthétique/);
  assert.match(source, /Compte de résultat/);
  assert.match(page, /FinanceDashboard/);
  assert.match(component, /Bilan synthétique/);
  assert.match(component, /Compte de résultat/);
  assert.match(component, /Source comptable non connectée/);
  assert.match(component, /No accounting ledger is configured/);
  assert.match(page, /getOwnedInvoiceFinanceSummary/);
  assert.match(component, /summary\.receivablesCents/);
  assert.match(component, /summary\.paidRevenueCents/);
  assert.match(data, /ownerId: user\.id/);
  assert.doesNotMatch(component, /1 284 500|962 300|734 800|2 318 600|4 280 000|3 820 000/);
  assert.match(shell, /href: "\/finance"/);

  const route = matrix.routes.find((item) => item.source_route === "/finance");
  assert.ok(route, "missing finance route in migration matrix");
  assert.equal(route.target_reference, "apps/web/app/(protected)/finance/page.js");
  assert.equal(route.status, "migrated-partial-invoice-backed-finance-ledger-pending");
  assert.match(route.validation, /MIG-137-owner-scoped-invoice-finance-summary/);
});

test("finance page is protected by the server-side session layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});

test("route matrix summary matches the route list", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const completed = matrix.routes.filter((route) => !route.status.startsWith("in-progress") && route.status !== "ui-structure-migrated-validation-pending").length;
  const inProgress = matrix.routes.filter((route) => route.status.startsWith("in-progress")).length;
  const pending = matrix.routes.filter((route) => route.status === "ui-structure-migrated-validation-pending").length;

  assert.equal(matrix.source_route_count, matrix.routes.length);
  assert.equal(matrix.completed_in_new_target, completed);
  assert.equal(matrix.in_progress_in_new_target, inProgress);
  assert.equal(matrix.pending, pending);
});
