import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("new Gull dashboard route exists and does not present fabricated metrics", async () => {
  const page = await readFile(path.join(root, "app/(protected)/dashboard/v1/page.js"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/dashboard.v1.html"), "utf8");
  assert.match(page, /export default async function DashboardV1Page/);
  assert.match(page, /getDashboardV1Sales/);
  assert.match(page, /facture\(s\) émise\(s\) et marquée\(s\) payée\(s\)/);
  assert.match(page, /Data source pending/);
  assert.match(page, /Connecter la source de données/);
  assert.doesNotMatch(page, /\$4021|205|40250|10250/);
  assert.match(page, /New Leads/);
  assert.match(page, /Last 20 Day Leads/);
  for (const panel of ["This Year Sales", "Sales by Countries", "Last Month Sales", "Last Week Sales", "New Users", "Top Selling Products"]) {
    assert.match(page, new RegExp(panel));
    assert.match(source, new RegExp(panel));
  }
  assert.doesNotMatch(page, /<button\b|MoreHorizontal/);
  assert.match(source, /This Year Sales/);
  assert.match(source, /Sales by Countries/);
});

test("protected route checks a validated server session before rendering", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /if \(!user\) redirect\("\/login\?reason=unauthenticated"\)/);
});

test("migration route matrix explicitly tracks each source route", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  assert.ok(matrix.routes.length >= 25);
  const v1 = matrix.routes.find((route) => route.source_route === "/dashboard/v1");
  assert.ok(v1);
  assert.equal(v1.source_reference, "TEMPLATE/gull/html/src/dashboard.v1.html");
  assert.equal(v1.target_reference, "apps/web/app/(protected)/dashboard/v1/page.js");
  assert.equal(v1.status, "migrated-partial-invoice-backed-sales-other-sources-pending");
  assert.ok(matrix.routes.every((route) => route.source_route && route.target_route && route.status && route.validation));
});

test("dashboard sales query uses the authenticated owner and only paid invoices", async () => {
  const service = await readFile(path.join(root, "lib/dashboard/v1-data.js"), "utf8");
  assert.match(service, /getRequestSessionUser/);
  assert.match(service, /ownerId:\s*user\.id/);
  assert.match(service, /status:\s*"paid"/);
  assert.doesNotMatch(service, /searchParams|request\.json/);
});
