import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildInvoiceItemRankingQuery } from "./lib/dashboard/invoice-item-ranking-query.js";

test("monthly invoice item ranking uses parameterized owner and UTC month boundaries", () => {
  const query = buildInvoiceItemRankingQuery("owner-private-id", "2026-11-01", "2026-11-09");
  assert.match(query.text, /invoice\.owner_id = \$1/);
  assert.match(query.text, /invoice\.issued_on >= \$2::date/);
  assert.match(query.text, /invoice\.issued_on <= \$3::date/);
  assert.match(query.text, /invoice\.status = 'paid'/);
  assert.match(query.text, /jsonb_array_elements/);
  assert.match(query.text, /GROUP BY line_item ->> 'description'/);
  assert.match(query.text, /ORDER BY SUM\(\(line_item ->> 'total'\)::numeric\) DESC/);
  assert.match(query.text, /LIMIT 6/);
  assert.deepEqual(query.values, ["owner-private-id", "2026-11-01", "2026-11-09"]);
  assert.doesNotMatch(query.text, /owner-private-id/);
});

test("Best Sellers keeps latest and month tabs accessible and connects validated invoice lines", async () => {
  const page = await readFile(new URL("./app/(protected)/dashboard/v2/page.js", import.meta.url), "utf8");
  const service = await readFile(new URL("./lib/dashboard/invoice-item-highlights.js", import.meta.url), "utf8");
  const tabs = await readFile(new URL("./components/dashboard/BestSellersTabs.jsx", import.meta.url), "utf8");
  const validation = await readFile(new URL("./lib/invoices/validation.js", import.meta.url), "utf8");
  const matrix = JSON.parse(await readFile(new URL("../../docs/migration/route-matrix.json", import.meta.url), "utf8"));

  assert.match(service, /getRequestSessionUser/);
  assert.match(service, /ownerId: user\.id, status: "paid"/);
  assert.match(service, /buildInvoiceItemRankingQuery\(user\.id, monthStart, currentDate\)/);
  assert.match(service, /getOwnedInvoiceItemHighlights/);
  assert.match(validation, /description: z\.string\(\)\.trim\(\)\.min\(1\)/);
  assert.match(validation, /quantity: z\.number\(\)\.finite\(\)\.positive\(\)/);
  assert.match(page, /<BestSellersTabs highlights=\{itemHighlights\}/);
  assert.match(tabs, /role="tablist"/);
  assert.match(tabs, /role="tab"/);
  assert.match(tabs, /ArrowRight/);
  assert.match(tabs, /ArrowLeft/);
  assert.match(tabs, /aria-selected=\{selected === index\}/);

  const route = matrix.routes.find((item) => item.target_route === "/dashboard/v2");
  assert.match(route.validation, /MIG-198-paid-invoice-item-latest-and-month-ranking/);
  for (const sourcePath of [
    "../../TEMPLATE/gull/html/src/dashboard.v2.html",
    "../../TEMPLATE/gull/html/src/layout1/dashboard2.html",
    "../../TEMPLATE/gull/html/src/layout2/dashboard2.html",
    "../../TEMPLATE/gull/html/src/layout4/dashboard2.html",
  ]) {
    const source = await readFile(new URL(sourcePath, import.meta.url), "utf8");
    assert.match(source, /Best Sellers/);
    assert.match(source, /Latest/);
    assert.match(source, /Month/);
  }
});
