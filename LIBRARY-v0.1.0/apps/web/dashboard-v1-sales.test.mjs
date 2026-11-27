import test from "node:test";
import assert from "node:assert/strict";
import { getPaidInvoiceQueryRange, summarizePaidInvoiceSales } from "./lib/dashboard/v1-sales.js";

test("Dashboard V1 aggregates only paid invoices into UTC year and previous periods", () => {
  const now = new Date("2026-11-06T12:00:00.000Z");
  const summary = summarizePaidInvoiceSales([
    { status: "paid", amount: "100.25", issuedOn: "2026-01-12T00:00:00.000Z" },
    { status: "paid", amount: "10.00", issuedOn: "2026-10-10T00:00:00.000Z" },
    { status: "paid", amount: "2.50", issuedOn: "2026-10-30T00:00:00.000Z" },
    { status: "paid", amount: "99.00", issuedOn: "2026-11-03T00:00:00.000Z" },
    { status: "pending", amount: "500.00", issuedOn: "2026-10-20T00:00:00.000Z" },
    { status: "paid", amount: "75.00", issuedOn: "2027-01-01T00:00:00.000Z" },
  ], now);

  assert.equal(summary.year, 2026);
  assert.equal(summary.currentMonth, 10);
  assert.equal(summary.yearCents, 21175n);
  assert.equal(summary.yearCount, 4);
  assert.equal(summary.previousMonthCents, 1250n);
  assert.equal(summary.previousMonthCount, 2);
  assert.equal(summary.previousWeekCents, 250n);
  assert.equal(summary.previousWeekCount, 1);
  assert.deepEqual(summary.monthlyCents[9], { month: 9, cents: 1250n, count: 2 });
});

test("Dashboard V1 invoice query includes the earliest comparison-period boundary", () => {
  const range = getPaidInvoiceQueryRange(new Date("2026-01-03T12:00:00.000Z"));
  assert.equal(range.toISOString(), "2025-12-01T00:00:00.000Z");
});
