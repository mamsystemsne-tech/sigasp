import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getSixMonthInvoiceRange, summarizeSixMonthInvoiceSales } from "./lib/charts/six-month-invoice-sales.js";

const root = path.dirname(fileURLToPath(import.meta.url));

test("rolling six-month invoice sales use UTC calendar months and paid records", () => {
  const now = new Date("2026-11-06T12:00:00Z");
  assert.equal(getSixMonthInvoiceRange(now).toISOString(), "2026-06-01T00:00:00.000Z");
  const summary = summarizeSixMonthInvoiceSales([
    { status: "paid", issuedOn: "2026-06-12T00:00:00Z", amount: "12.34" },
    { status: "pending", issuedOn: "2026-06-19T00:00:00Z", amount: "99.99" },
    { status: "paid", issuedOn: "2026-11-07T00:00:00Z", amount: "3.00" },
    { status: "paid", issuedOn: "2026-05-31T00:00:00Z", amount: "4.00" },
  ], now);
  assert.equal(summary.months.length, 6);
  assert.deepEqual(summary.months.map(({ year, month, cents, count }) => [year, month, cents, count]), [
    [2026, 5, 1234n, 1], [2026, 6, 0n, 0], [2026, 7, 0n, 0], [2026, 8, 0n, 0], [2026, 9, 0n, 0], [2026, 10, 0n, 0],
  ]);
});

test("Chart.js route uses an owner-scoped invoice query and exposes the real chart accessibly", async () => {
  const page = await readFile(path.join(root, "app/(protected)/charts/chartjs/page.js"), "utf8");
  const source = await readFile(path.join(root, "lib/charts/six-month-invoice-sales-data.js"), "utf8");
  const chart = await readFile(path.join(root, "components/charts/InvoiceSalesSixMonthChart.jsx"), "utf8");
  assert.match(page, /getSixMonthInvoiceSales/);
  assert.match(source, /ownerId: user\.id/);
  assert.match(source, /status: "paid"/);
  assert.match(chart, /role="img" aria-label/);
  assert.match(chart, /<table className="sr-only">/);
});
