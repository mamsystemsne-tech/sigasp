import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildRecentPaidInvoicesQuery } from "./lib/dashboard/recent-paid-invoices-query.js";

test("recent sales dashboard query is paid-only, owner-scoped, bounded, and field-limited", () => {
  assert.deepEqual(buildRecentPaidInvoicesQuery("owner-123"), {
    where: { ownerId: "owner-123", status: "paid" },
    orderBy: [{ issuedOn: "desc" }, { id: "desc" }],
    take: 6,
    select: { id: true, number: true, client: true, amount: true, issuedOn: true, status: true },
  });
});

test("Dashboard V2 sales rows follow the Gull table and expose only owned paid invoices", async () => {
  const page = await readFile(new URL("./app/(protected)/dashboard/v2/page.js", import.meta.url), "utf8");
  const service = await readFile(new URL("./lib/dashboard/recent-paid-invoices.js", import.meta.url), "utf8");
  const table = await readFile(new URL("./components/dashboard/RecentPaidInvoicesTable.jsx", import.meta.url), "utf8");
  const matrix = JSON.parse(await readFile(new URL("../../docs/migration/route-matrix.json", import.meta.url), "utf8"));

  assert.match(service, /getRequestSessionUser/);
  assert.match(service, /buildRecentPaidInvoicesQuery\(user\.id\)/);
  assert.match(page, /getOwnedRecentPaidInvoices/);
  assert.match(page, /<RecentPaidInvoicesTable invoices=\{recentInvoices\}/);
  for (const heading of ["Facture", "Client", "Montant", "Statut"]) assert.ok(table.includes(heading));
  assert.equal((table.match(/scope="col"/g) ?? []).length, 5);
  assert.match(table, /overflow-x-auto/);
  assert.doesNotMatch(table, /<button\b|<a\b|Delete|Edit/);

  const route = matrix.routes.find((item) => item.target_route === "/dashboard/v2");
  assert.match(route.validation, /MIG-197-owner-scoped-recent-paid-invoices/);
  for (const sourcePath of [
    "../../TEMPLATE/gull/html/src/dashboard.v2.html",
    "../../TEMPLATE/gull/html/src/layout1/dashboard2.html",
    "../../TEMPLATE/gull/html/src/layout2/dashboard2.html",
    "../../TEMPLATE/gull/html/src/layout4/dashboard2.html",
  ]) {
    const source = await readFile(new URL(sourcePath, import.meta.url), "utf8");
    assert.match(source, /Total Sales/);
    assert.match(source, /sales_table/);
    assert.match(source, /Product/);
    assert.match(source, /Delivered|Pending|Not Delivered/);
  }
});
