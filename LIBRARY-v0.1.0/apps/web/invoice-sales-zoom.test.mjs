import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getInvoiceSalesZoomMonths } from "./lib/charts/invoice-sales-zoom-data.js";

test("six-month zoom uses the rolling owner-scoped range across a year boundary", () => {
  const months = [
    { year: 2025, month: 7, cents: 10n, count: 1 },
    { year: 2025, month: 8, cents: 0n, count: 0 },
    { year: 2025, month: 9, cents: 20n, count: 1 },
    { year: 2025, month: 10, cents: 0n, count: 0 },
    { year: 2025, month: 11, cents: 30n, count: 1 },
    { year: 2026, month: 0, cents: 40n, count: 1 },
  ];
  const selected = getInvoiceSalesZoomMonths({
    annualSales: { year: 2026, currentMonth: 0, monthlyCents: [{ month: 0, cents: 40n, count: 1 }] },
    sixMonthSales: { months },
  }, 6);

  assert.deepEqual(selected, months);
  assert.equal(selected.length, 6);
  assert.deepEqual(selected.map(({ year, month }) => [year, month]).at(-1), [2026, 0]);
});

test("year zoom stops at the current UTC month and excludes future zero-filled months", () => {
  const annualSales = {
    year: 2026,
    currentMonth: 2,
    monthlyCents: Array.from({ length: 12 }, (_, month) => ({ month, cents: 0n, count: 0 })),
  };
  const selected = getInvoiceSalesZoomMonths({ annualSales, sixMonthSales: null }, 12);
  assert.deepEqual(selected.map(({ month, year }) => [year, month]), [[2026, 0], [2026, 1], [2026, 2]]);
});

test("ECharts zoom receives the rolling six-month invoice source and keeps the accessible period table", async () => {
  const page = await readFile(new URL("./app/(protected)/charts/echarts/page.js", import.meta.url), "utf8");
  const legacy = await readFile(new URL("./components/charts/LegacyChartPage.jsx", import.meta.url), "utf8");
  const chart = await readFile(new URL("./components/charts/InvoiceSalesZoomChart.jsx", import.meta.url), "utf8");
  assert.match(page, /getSixMonthInvoiceSales\(\)/);
  assert.match(page, /echartSixMonthSales=\{echartSixMonthSales\}/);
  assert.match(legacy, /InvoiceSalesZoomChart sales=\{annualSales\} sixMonthSales=\{echartSixMonthSales\}/);
  assert.match(chart, /aria-pressed=\{windowSize === size\}/);
  assert.match(chart, /<table className="sr-only">/);
});

test("ApexCharts time-series zoom maps Gull stock movement controls to paid invoices", async () => {
  const page = await readFile(new URL("./app/(protected)/charts/apex-line/page.js", import.meta.url), "utf8");
  assert.match(page, /charts\[2\] = "Paid invoice zoom/);
  assert.match(page, /index === 2/);
  assert.match(page, /InvoiceSalesZoomChart sales=\{sales\} sixMonthSales=\{sixMonthSales\}/);
  assert.match(page, /getSixMonthInvoiceSales\(\)/);
});
