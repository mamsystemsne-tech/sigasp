import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { summarizeMonthlyInvoiceScatter, summarizePaidInvoiceScatter } from "./lib/charts/invoice-scatter.js";

test("paid invoice scatter uses UTC issue dates, exact amounts, and stable order", () => {
  const summary = summarizePaidInvoiceScatter([
    { id: "b", status: "paid", issuedOn: "2026-02-02T21:00:00-05:00", amount: "13.25" },
    { id: "a", status: "paid", issuedOn: "2026-02-03T03:00:00Z", amount: "7.10" },
    { id: "c", status: "pending", issuedOn: "2026-02-03T03:00:00Z", amount: "99.00" },
    { id: "d", status: "paid", issuedOn: "2025-12-31T00:00:00Z", amount: "4.00" },
  ], 2026);
  assert.deepEqual(summary.points.map(({ id, date, cents }) => [id, date, cents]), [
    ["b", "2026-02-03", 1325n], ["a", "2026-02-03", 710n],
  ]);
});

test("monthly scatter preserves paid invoice counts and exact revenue cents", () => {
  const result = summarizeMonthlyInvoiceScatter({ monthlyCents: [
    { month: 0, count: 2, cents: 12345n },
    { month: 1, count: 0, cents: 0n },
  ] });
  assert.deepEqual(result, [
    { month: 0, count: 2, cents: 12345n },
    { month: 1, count: 0, cents: 0n },
  ]);
  assert.deepEqual(summarizeMonthlyInvoiceScatter(null), []);
});

test("scatter route is owner-scoped and reveals only issue date and amount", async () => {
  const data = await readFile(new URL("./lib/charts/invoice-scatter-data.js", import.meta.url), "utf8");
  const chart = await readFile(new URL("./components/charts/PaidInvoiceScatterChart.jsx", import.meta.url), "utf8");
  const page = await readFile(new URL("./app/(protected)/charts/apex-scatter/page.js", import.meta.url), "utf8");
  assert.match(data, /ownerId: user\.id/);
  assert.match(data, /status: "paid"/);
  assert.doesNotMatch(data, /client|email|billTo/);
  assert.match(chart, /role="img" aria-label=/);
  assert.match(chart, /<table className="sr-only">/);
  assert.match(page, /invoiceScatterPanelIndices=\{\[0, 1\]\}/);
  assert.match(page, /0: "volume-revenue", 1: "datetime"/);
  assert.match(page, /getPaidInvoiceSalesSummary/);
  assert.match(chart, /variant === "volume-revenue"/);
  assert.match(chart, /Factures payées par mois/);
});
