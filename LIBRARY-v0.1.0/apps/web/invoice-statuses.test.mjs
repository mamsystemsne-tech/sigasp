import test from "node:test";
import assert from "node:assert/strict";
import { getMonthlyInvoiceTotals, summarizeInvoicePaidShare, summarizeInvoiceStatusesByMonth } from "./lib/charts/invoice-statuses.js";

test("monthly invoice totals preserve the month while summing recognized statuses", () => {
  const summary = summarizeInvoiceStatusesByMonth([
    { issuedOn: "2026-01-02T00:00:00Z", status: "paid" },
    { issuedOn: "2026-01-03T00:00:00Z", status: "pending" },
    { issuedOn: "2026-02-01T00:00:00Z", status: "draft" },
  ], 2026);
  assert.deepEqual(getMonthlyInvoiceTotals(summary).slice(0, 3), [
    { month: 0, total: 2 }, { month: 1, total: 1 }, { month: 2, total: 0 },
  ]);
  assert.deepEqual(getMonthlyInvoiceTotals(null), []);
});

test("invoice status chart groups the owner's invoices by UTC month and status", () => {
  const result = summarizeInvoiceStatusesByMonth([
    { issuedOn: "2026-01-02T00:00:00Z", status: "paid" },
    { issuedOn: "2026-01-12T00:00:00Z", status: "pending" },
    { issuedOn: "2026-02-01T00:00:00Z", status: "draft" },
    { issuedOn: "2026-03-01T00:00:00Z", status: "unknown" },
    { issuedOn: "2025-12-31T23:00:00Z", status: "paid" },
  ], 2026);
  assert.equal(result.monthly.length, 12);
  assert.deepEqual(result.monthly[0].statuses, { paid: 1, pending: 1, draft: 0, void: 0 });
  assert.deepEqual(result.monthly[1].statuses, { paid: 0, pending: 0, draft: 1, void: 0 });
  assert.deepEqual(result.monthly[2].statuses, { paid: 0, pending: 0, draft: 0, void: 0 });
});

test("paid invoice share measures current paid statuses against all recognized invoices", () => {
  const summary = summarizeInvoiceStatusesByMonth([
    { issuedOn: "2026-02-02T00:00:00Z", status: "paid" },
    { issuedOn: "2026-02-03T00:00:00Z", status: "pending" },
    { issuedOn: "2026-02-04T00:00:00Z", status: "draft" },
    { issuedOn: "2026-02-05T00:00:00Z", status: "void" },
  ], 2026);
  assert.deepEqual(summarizeInvoicePaidShare(summary), { year: 2026, paid: 1, total: 4, percentage: 25 });
  assert.equal(summarizeInvoicePaidShare(null), null);
  assert.deepEqual(summarizeInvoicePaidShare(summarizeInvoiceStatusesByMonth([], 2026)), { year: 2026, paid: 0, total: 0, percentage: null });
});

test("the stacked chart is server-authenticated, meaningful without samples, and screen-reader accessible", async () => {
  const { readFile } = await import("node:fs/promises");
  const data = await readFile(new URL("./lib/charts/invoice-status-data.js", import.meta.url), "utf8");
  const page = await readFile(new URL("./app/(protected)/charts/apex-bar/page.js", import.meta.url), "utf8");
  const chart = await readFile(new URL("./components/charts/InvoiceStatusStackedColumnChart.jsx", import.meta.url), "utf8");
  const areaChart = await readFile(new URL("./components/charts/InvoiceStatusStackedAreaChart.jsx", import.meta.url), "utf8");
  const pieChart = await readFile(new URL("./components/charts/InvoiceStatusPieChart.jsx", import.meta.url), "utf8");
  const radialChart = await readFile(new URL("./components/charts/InvoicePaidShareRadialChart.jsx", import.meta.url), "utf8");
  const multiRadialChart = await readFile(new URL("./components/charts/InvoiceStatusMultiRadialChart.jsx", import.meta.url), "utf8");
  const quarterlyRadar = await readFile(new URL("./components/charts/InvoiceQuarterlyStatusRadarChart.jsx", import.meta.url), "utf8");
  const salesRadar = await readFile(new URL("./components/charts/QuarterlyInvoiceSalesRadarChart.jsx", import.meta.url), "utf8");
  assert.match(data, /getRequestSessionUser/);
  assert.match(data, /ownerId: user\.id/);
  assert.match(page, /invoiceStatusByMonthPanelIndices=\{\[0, 1, 2, 4, 5\]\}/);
  const columnPage = await readFile(new URL("./app/(protected)/charts/apex-column/page.js", import.meta.url), "utf8");
  assert.match(columnPage, /invoiceStatusByMonthPanelIndices=\{\[1, 2, 4\]\}/);
  assert.match(columnPage, /1: "labels", 2: "stacked", 4: "distributed"/);
  assert.match(chart, /variant === "simple" \|\| variant === "labels"/);
  assert.match(chart, /variant === "patterned"/);
  assert.match(chart, /variant === "distributed"/);
  assert.match(chart, /idPrefix/);
  assert.match(chart, /role="img" aria-label=/);
  assert.match(chart, /<table className="sr-only">/);
  assert.match(areaChart, /summary\.monthly/);
  assert.match(areaChart, /fillOpacity="\.72"/);
  assert.match(areaChart, /role="img" aria-label=/);
  assert.match(areaChart, /<table className="sr-only">/);
  assert.match(pieChart, /summary\.monthly\.reduce/);
  assert.match(pieChart, /conic-gradient/);
  assert.match(pieChart, /variant === "donut"/);
  assert.match(pieChart, /inset-\[27%\]/);
  const piePage = await readFile(new URL("./app/(protected)/charts/apex-pie-donut/page.js", import.meta.url), "utf8");
  assert.match(piePage, /invoiceStatusPiePanelIndex=\{0\}/);
  assert.match(piePage, /invoiceStatusDonutPanelIndex=\{1\}/);
  assert.match(pieChart, /<table className="sr-only">/);
  assert.match(radialChart, /summarizeInvoicePaidShare/);
  assert.match(radialChart, /role="img" aria-label/);
  assert.match(radialChart, /<table className="sr-only">/);
  assert.match(radialChart, /variant === "angle"/);
  assert.match(radialChart, /pathLength="330"/);
  assert.match(radialChart, /linearGradient id="invoice-paid-gradient"/);
  assert.match(radialChart, /variant === "gauge"/);
  assert.match(radialChart, /pathLength="220"/);
  assert.match(radialChart, /variant === "half"/);
  assert.match(radialChart, /Array\.from\(\{ length: 11 \}/);
  assert.match(multiRadialChart, /owner|invoiceStatuses|summary\.monthly/);
  assert.match(multiRadialChart, /<table className="w-full text-left text-sm">/);
  assert.match(quarterlyRadar, /summary\.monthly\.slice/);
  assert.match(quarterlyRadar, /<table className="w-full text-left text-xs">/);
  assert.match(salesRadar, /summary\.monthlyCents\.slice/);
  assert.match(salesRadar, /<table className="w-full text-left text-sm">/);
});
