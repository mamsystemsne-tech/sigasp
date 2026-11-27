import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getInvoiceCandlestickStart, summarizeInvoiceCandlesticks } from "./lib/charts/invoice-candlesticks.js";

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(webRoot, "../..");

test("invoice candlesticks group actual amounts into deterministic daily OHLC values", () => {
  const candles = summarizeInvoiceCandlesticks([
    { id: "b", createdAt: new Date("2026-11-10T14:00:00Z"), amount: "30.25" },
    { id: "c", createdAt: new Date("2026-11-10T16:00:00Z"), amount: "9.10" },
    { id: "a", createdAt: new Date("2026-11-10T09:00:00Z"), amount: "12.00" },
    { id: "d", createdAt: new Date("2026-11-11T10:00:00Z"), amount: "18.50" },
  ]);

  assert.deepEqual(candles, [
    { date: "2026-11-10", openCents: 1200n, highCents: 3025n, lowCents: 910n, closeCents: 910n, count: 3 },
    { date: "2026-11-11", openCents: 1850n, highCents: 1850n, lowCents: 1850n, closeCents: 1850n, count: 1 },
  ]);
});

test("invoice candlestick window starts at UTC midnight 29 days before today", () => {
  assert.equal(getInvoiceCandlestickStart(new Date("2026-11-11T15:30:00Z")).toISOString(), "2026-10-13T00:00:00.000Z");
});

test("candlestick page reads only the signed-in owner's invoices and renders the accessible Gull panel", async () => {
  const [service, page, chart, matrixText] = await Promise.all([
    readFile(path.join(webRoot, "lib/charts/invoice-candlestick-data.js"), "utf8"),
    readFile(path.join(webRoot, "app/(protected)/charts/apex-candlestick/page.js"), "utf8"),
    readFile(path.join(webRoot, "components/charts/InvoiceCandlestickChart.jsx"), "utf8"),
    readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"),
  ]);
  const matrix = JSON.parse(matrixText);
  const route = matrix.routes.find((item) => item.source_route === "/charts/apex-candlestick");

  assert.match(service, /getRequestSessionUser/);
  assert.match(service, /ownerId: user\.id/);
  assert.match(service, /createdAt: \{ gte: start, lte: now \}/);
  assert.match(page, /getOwnedInvoiceCandlesticks/);
  assert.match(chart, /Ouverture/);
  assert.match(chart, /Plus haut/);
  assert.match(chart, /Plus bas/);
  assert.match(chart, /Clôture/);
  assert.match(chart, /<div className="sr-only">\s*<table>/);
  assert.match(chart, /Aucune facture créée sur les 30 derniers jours/);
  assert.equal((await import("./lib/charts/apex-chart-pages.js")).apexChartPages.candlestick.columns, "grid-cols-1");
  assert.equal(route.source_reference, "TEMPLATE/gull/html/src/charts.apexCandleStickCharts.html");
  assert.equal(route.additional_source_references.length, 4);
  assert.equal(route.status, "migrated-partial-owner-scoped-invoice-amount-candles-visual-review-pending");
});
