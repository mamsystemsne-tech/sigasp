import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

for (const version of [2, 3, 4]) {
  test(`dashboard V${version} has a dedicated target page mapped to Gull HTML`, async () => {
    const page = await readFile(path.join(root, `app/(protected)/dashboard/v${version}/page.js`), "utf8");
    const source = await readFile(path.join(projectRoot, `TEMPLATE/gull/html/src/dashboard.v${version}.html`), "utf8");
    assert.match(page, new RegExp(`DashboardV${version}Page`));
    assert.match(source, new RegExp(`Version ${version}`));
    assert.match(page, /R.f.rence Gull HTML/);
    assert.match(page, /Source non connect/i);
    assert.doesNotMatch(page, /\$44,909|\$1000|\$500|2589|4589|7589|3589|698 212|369 212/);
    assert.match(page, /export const metadata/);
  });
}

test("dashboard V2 preserves the Gull panel hierarchy without demo data or inert actions", async () => {
  const page = await readFile(path.join(root, "app/(protected)/dashboard/v2/page.js"), "utf8");
  const data = await readFile(path.join(root, "lib/dashboard/v1-data.js"), "utf8");
  const usersTable = await readFile(path.join(root, "components/dashboard/AdminRecentUsersTable.jsx"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/dashboard.v2.html"), "utf8");

  for (const panel of [
    "Today's Upload", "New Users", "Total sales", "Sales", "Last Month Summary",
    "Top Authors", "Travel Different Countries",
    "Best Sellers", "Latest Log",
  ]) {
    assert.ok(source.includes(panel), `Gull source is missing ${panel}`);
    assert.ok(page.includes(panel), `Dashboard V2 is missing ${panel}`);
  }
  assert.ok(source.includes("Mutual Friends"), "Gull source is missing Mutual Friends");
  assert.ok(page.includes('<Panel title="Contacts">'), "Mutual Friends source is mapped to real contacts");
  assert.ok(source.includes("Notification"), "Gull source is missing its notification panel");
  assert.ok(page.includes('<Panel title="Messages reçus">'), "Notification panel is mapped to received inbox messages");
  assert.match(page, /<RecentPaidInvoicesTable invoices=\{recentInvoices\}/);
  for (const column of ["Nom", "E-mail"]) assert.ok(usersTable.includes(column));
  assert.equal((usersTable.match(/scope="col"/g) ?? []).length, 5);
  assert.doesNotMatch(usersTable, /Avatar|Action/);
  assert.doesNotMatch(page, /<button\b|Jessica Mitchell|David Hopkins|Portable Speaker|2589|4589|7589|4021|\$1200/);
  assert.equal((page.match(/<Panel title=/g) ?? []).length, 10);

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((item) => item.source_route === "/dashboard/v2");
  assert.equal(route.status, "migrated-partial-invoice-backed-sales-other-sources-pending");
  assert.match(route.validation, /MIG-134-owner-scoped-paid-invoice-sales-and-month-summary/);
  assert.match(route.validation, /MIG-196-admin-only-recent-user-directory/);
  assert.match(route.validation, /MIG-199-owner-scoped-contacts-and-api-search/);
  assert.match(route.validation, /MIG-200-owner-scoped-inbox-messages/);
  assert.match(page, /getPaidInvoiceSalesSummary/);
  assert.match(page, /PaidInvoiceSalesChart/);
  assert.match(page, /previousMonthCount/);
  assert.match(data, /ownerId: user\.id/);
});

test("dashboard V3 preserves Gull sections without demo profiles or enabled payment controls", async () => {
  const page = await readFile(path.join(root, "app/(protected)/dashboard/v3/page.js"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/dashboard.v3.html"), "utf8");

  for (const panel of [
    "Network Stats", "Backups", "Databases", "Space used", "Downloaded",
    "Recent Notifications", "Basic Column chart", "Payment Form #01",
    "Developers",
  ]) {
    assert.ok(source.includes(panel), `Gull source is missing ${panel}`);
    assert.ok(page.includes(panel), `Dashboard V3 is missing ${panel}`);
  }
  assert.equal((page.match(/<StatCard /g) ?? []).length, 4);
  assert.ok(source.includes("Project Completion Rate"), "Gull source is missing its project completion section");
  assert.equal((page.match(/<Panel title="(?:Taux de t.ch.s|T.ches actives)"/g) ?? []).length, 2);
  assert.match(page, /getOwnedTaskSummary/);
  assert.match(page, /aria-valuenow=\{summary\.completionPercent\}/);
  assert.match(page, /<fieldset disabled/);
  assert.match(page, /<button type="button" disabled/);
  assert.match(page, /aucune donn.e de carte/i);
  assert.doesNotMatch(page, /Jassica Hike|James Hike|Product featured.*\$40|698 212|369 212|Total: 32|Total: 302|160GB|30GB|<button[^>]*>\s*Follow\s*</);

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((item) => item.source_route === "/dashboard/v3");
  assert.equal(route.status, "migrated-partial-owner-scoped-task-and-product-data-other-metrics-pending");
  assert.match(route.validation, /MIG-135-owner-scoped-task-completion-summary/);
  assert.match(route.validation, /MIG-147-owner-scoped-recent-products-two/);
});

test("dashboard V4 preserves the Gull HTML sections without demo data or payment inputs", async () => {
  const page = await readFile(path.join(root, "app/(protected)/dashboard/v4/page.js"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/dashboard.v4.html"), "utf8");
  const usersTable = await readFile(path.join(root, "components/dashboard/AdminRecentUsersTable.jsx"), "utf8");

  for (const [sourceLabel, targetLabel] of [
    ["INCOME", "Income"],
    ["APPROVE", "Approve"],
    ["transaction", "Transaction"],
    ["SALES", "Sales"],
  ]) {
    assert.ok(source.includes(sourceLabel), `Gull source is missing ${sourceLabel}`);
    assert.ok(page.includes(targetLabel), `Dashboard V4 is missing ${targetLabel}`);
  }
  for (const section of [
    "Finance Summary", "Sales by Countries", "Exclusive datatable plugin",
    "Users", "Card Information", "Sales Stats", "New Users",
  ]) {
    assert.ok(source.includes(section), `Gull source is missing ${section}`);
    assert.ok(page.includes(section), `Dashboard V4 is missing ${section}`);
  }
  for (const column of ["Company", "Managed By", "Product", "Price"]) assert.ok(page.includes(column));
  for (const column of ["Nom", "E-mail"]) assert.ok(usersTable.includes(column));
  assert.equal((usersTable.match(/scope="col"/g) ?? []).length, 5);
  assert.equal((page.match(/<Stat icon=/g) ?? []).length, 4);
  assert.equal((page.match(/<Panel title=/g) ?? []).length, 8);
  assert.match(page, /getPaidInvoiceSalesSummary/);
  assert.match(page, /PaidInvoiceSalesChart/);
  assert.match(page, /sales\.yearCents/);
  assert.match(page, /label="Income" value=\{income\}/);
  assert.match(page, /Factures pay/);
  assert.match(page, /information personnelle/i);
  assert.doesNotMatch(page, /<button\b|<input\b|<a\b|Anna Strong|Smith Doe|UI Lib|\$44,909|\$1000|\$500|790,420|July 25,2019/);

  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const route = matrix.routes.find((item) => item.source_route === "/dashboard/v4");
  assert.equal(route.status, "migrated-partial-invoice-backed-sales-other-sources-pending");
  assert.match(route.validation, /MIG-136-owner-scoped-paid-invoice-sales/);
  assert.match(route.validation, /MIG-194-income-stat-uses-owner-scoped-current-year-paid-invoice-cents/);
});

test("sidebar exposes all four migrated dashboard routes", async () => {
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  for (const version of [1, 2, 3, 4]) assert.match(shell, new RegExp(`/dashboard/v${version}`));
});

test("route matrix points V2-V4 to new Next.js pages and Gull HTML sources", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  for (const version of [2, 3, 4]) {
    const route = matrix.routes.find((item) => item.source_route === `/dashboard/v${version}`);
    assert.ok(route, `missing route V${version}`);
    assert.equal(route.source_reference, `TEMPLATE/gull/html/src/dashboard.v${version}.html`);
    assert.equal(route.target_reference, `apps/web/app/(protected)/dashboard/v${version}/page.js`);
    assert.match(route.status, /migrated/);
  }
});
