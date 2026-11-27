import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { apexChartPages } from "./lib/charts/apex-chart-pages.js";

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(webRoot, "../..");
const routes = {
  area: ["/charts/apex-area", "apex-area", 6],
  bar: ["/charts/apex-bar", "apex-bar", 6],
  bubble: ["/charts/apex-bubble", "apex-bubble", 2],
  candlestick: ["/charts/apex-candlestick", "apex-candlestick", 1],
  column: ["/charts/apex-column", "apex-column", 5],
  mix: ["/charts/apex-mix", "apex-mix", 4],
  "pie-donut": ["/charts/apex-pie-donut", "apex-pie-donut", 6],
  "radial-bar": ["/charts/apex-radial-bar", "apex-radial-bar", 7],
  scatter: ["/charts/apex-scatter", "apex-scatter", 2],
  sparkline: ["/charts/apex-sparkline", "apex-sparkline", 11],
};

test("each HTML-only ApexCharts screen has a distinct protected LIBRARY route", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const component = await readFile(path.join(webRoot, "components/charts/ApexChartPage.jsx"), "utf8");
  const invoiceChart = await readFile(path.join(webRoot, "components/charts/InvoiceSalesLineChart.jsx"), "utf8");

  assert.equal(Object.keys(routes).length, 10);
  assert.match(component, /Aucune série disponible/);
  assert.match(component, /valeurs de démonstration Gull ne sont pas présentées comme des données réelles/);

  for (const [key, [routePath, slug, panelCount]] of Object.entries(routes)) {
    const config = apexChartPages[key];
    const sourceReference = `TEMPLATE/gull/html/src/${config.source}`;
    const targetReference = `apps/web/app/(protected)/charts/${slug}/page.js`;
    const route = matrix.routes.find((entry) => entry.source_route === routePath);
    const source = await readFile(path.join(projectRoot, sourceReference), "utf8");
    const page = await readFile(path.join(webRoot, `app/(protected)/charts/${slug}/page.js`), "utf8");
    const sourcePanelCount = (source.match(/<div[^>]+id="[^"]+"/giu) ?? []).length - 1;

    assert.ok(route, `missing matrix entry for ${routePath}`);
    assert.equal(route.target_route, routePath);
    assert.equal(route.source_reference, sourceReference);
    assert.equal(route.target_reference, targetReference);
    const expectedPartialStatus = {
      "/charts/apex-area": "migrated-partial-invoice-backed-area-chart-other-sources-pending",
      "/charts/apex-column": "migrated-partial-owner-scoped-invoice-column-status-variants-negative-series-pending",
      "/charts/apex-bar": "migrated-partial-owner-scoped-invoice-status-bars-one-negative-series-pending",
      "/charts/apex-sparkline": "migrated-partial-owner-scoped-invoice-sparkline-other-mini-charts-pending",
      "/charts/apex-pie-donut": "migrated-partial-owner-scoped-invoice-status-and-product-category-pie-donut-other-charts-pending",
      "/charts/apex-radial-bar": "migrated-partial-owner-scoped-multi-invoice-radials-custom-angle-gradient-gauges-image-pending",
      "/charts/apex-mix": "migrated-partial-owner-scoped-invoice-mix-four-panels-visual-review-pending",
      "/charts/apex-radar": "migrated-partial-owner-scoped-status-and-sales-radar-other-variants-pending",
      "/charts/apex-bubble": "migrated-partial-owner-scoped-invoice-bubbles-two-panels-visual-review-pending",
      "/charts/apex-scatter": "migrated-partial-owner-scoped-invoice-scatter-two-panels-visual-review-pending",
      "/charts/apex-candlestick": "migrated-partial-owner-scoped-invoice-amount-candles-visual-review-pending",
    }[routePath];
    assert.equal(route.status, expectedPartialStatus ?? "migrated-structure-data-source-pending");
    assert.equal(config.panels.length, panelCount, `${routePath} panel inventory changed`);
    assert.equal(sourcePanelCount, panelCount, `${sourceReference} chart container count changed`);
    assert.match(page, /ApexChartPage/);
    assert.match(page, new RegExp(`apexChartPages\\.${key.replaceAll("-", "")}|apexChartPages\\["${key}"\\]`));
    assert.doesNotMatch(page, /TEMPLATE\//);
  }

  const areaPage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-area/page.js"), "utf8");
  assert.match(areaPage, /getPaidInvoiceSalesSummary/);
  assert.match(areaPage, /getOwnedInvoiceStatusByMonth/);
  assert.match(areaPage, /invoiceStatusAreaPanelIndices=\{\[4\]\}/);
  assert.match(areaPage, /invoiceSalesVariant="area"/);
  assert.match(areaPage, /invoiceSalesPanelIndices=\{\[1, 2\]\}/);
  assert.match(areaPage, /1: "area-spline", 2: "area-timeline"/);
  assert.match(invoiceChart, /variant === "area"/);
  assert.match(invoiceChart, /variant === "area-spline"/);
  assert.match(invoiceChart, /variant === "area-timeline"/);
  assert.match(invoiceChart, /smoothPath/);
  const columnPage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-column/page.js"), "utf8");
  assert.match(columnPage, /getPaidInvoiceSalesSummary/);
  assert.match(columnPage, /invoiceSalesVariant="column"/);
  assert.match(columnPage, /invoiceStatusByMonthPanelIndices=\{\[1, 2, 4\]\}/);
  assert.match(columnPage, /1: "labels", 2: "stacked", 4: "distributed"/);
  assert.match(invoiceChart, /variant === "column"/);
  const barPage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-bar/page.js"), "utf8");
  const statusData = await readFile(path.join(webRoot, "lib/charts/invoice-status-data.js"), "utf8");
  const statusChart = await readFile(path.join(webRoot, "components/charts/InvoiceStatusStackedColumnChart.jsx"), "utf8");
  assert.match(barPage, /getOwnedInvoiceStatusByMonth/);
  assert.match(barPage, /invoiceStatusByMonth=\{invoiceStatusByMonth\}/);
  assert.match(statusData, /ownerId: user\.id/);
  assert.match(statusChart, /Nombre mensuel de factures par statut/);
  assert.match(statusChart, /variant === "distributed"/);
  const sparklinePage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-sparkline/page.js"), "utf8");
  const sparklineChart = await readFile(path.join(webRoot, "components/charts/InvoiceSalesSparkline.jsx"), "utf8");
  assert.match(sparklinePage, /getPaidInvoiceSalesSummary/);
  assert.match(sparklinePage, /invoiceSalesVariant="sparkline"/);
  assert.match(sparklineChart, /role="img" aria-label/);
  assert.match(sparklineChart, /<table className="sr-only">/);
  const piePage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-pie-donut/page.js"), "utf8");
  const pieChart = await readFile(path.join(webRoot, "components/charts/InvoiceStatusPieChart.jsx"), "utf8");
  assert.match(piePage, /getOwnedInvoiceStatusByMonth/);
  assert.match(piePage, /invoiceStatusPie=\{invoiceStatusPie\}/);
  assert.match(pieChart, /role="img" aria-label/);
  assert.match(pieChart, /<table className="sr-only">/);
  const radialPage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-radial-bar/page.js"), "utf8");
  const radialChart = await readFile(path.join(webRoot, "components/charts/InvoicePaidShareRadialChart.jsx"), "utf8");
  assert.match(radialPage, /getOwnedInvoiceStatusByMonth/);
  assert.match(radialPage, /invoicePaidShare=\{invoicePaidShare\}/);
  assert.match(radialChart, /summarizeInvoicePaidShare/);
  const mixPage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-mix/page.js"), "utf8");
  assert.match(mixPage, /getPaidInvoiceSalesSummary/);
  assert.match(mixPage, /getOwnedInvoiceStatusByMonth/);
  assert.match(mixPage, /invoiceMixPanelIndices=\{\[0, 1, 2, 3\]\}/);
  assert.match(mixPage, /0: "line-column", 1: "multiple-y", 2: "line-area", 3: "line-column-area"/);
  const mixChart = await readFile(path.join(webRoot, "components/charts/InvoiceMixChart.jsx"), "utf8");
  assert.match(mixChart, /role="img" aria-label=/);
  assert.match(mixChart, /<table className="sr-only">/);
  assert.match(mixChart, /paidCents/);
  assert.match(mixChart, /invoiceStatusByMonth/);
  const radarPage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-radar/page.js"), "utf8");
  const radarChart = await readFile(path.join(webRoot, "components/charts/InvoiceStatusRadarChart.jsx"), "utf8");
  assert.match(radarPage, /getOwnedInvoiceStatusByMonth/);
  assert.match(radarPage, /<InvoiceStatusRadarChart summary=\{invoiceStatuses\}/);
  assert.match(radarChart, /role="img" aria-label/);
  assert.match(radarChart, /<table className="w-full/);
  const bubblePage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-bubble/page.js"), "utf8");
  const bubbleChart = await readFile(path.join(webRoot, "components/charts/PaidInvoiceBubbleChart.jsx"), "utf8");
  assert.match(bubblePage, /getOwnedPaidInvoiceBubbles/);
  assert.match(bubblePage, /invoiceBubblePanelIndices=\{\[0, 1\]\}/);
  assert.match(bubbleChart, /point\.count/);
  assert.match(bubbleChart, /Nombre de factures/);
  assert.match(bubbleChart, /radialGradient/);
  const scatterPage = await readFile(path.join(webRoot, "app/(protected)/charts/apex-scatter/page.js"), "utf8");
  const scatterChart = await readFile(path.join(webRoot, "components/charts/PaidInvoiceScatterChart.jsx"), "utf8");
  assert.match(scatterPage, /getOwnedPaidInvoiceScatter/);
  assert.match(scatterPage, /getPaidInvoiceSalesSummary/);
  assert.match(scatterPage, /invoiceScatterPanelIndices=\{\[0, 1\]\}/);
  assert.match(scatterPage, /0: "volume-revenue", 1: "datetime"/);
  assert.match(scatterChart, /variant === "volume-revenue"/);
  assert.match(scatterChart, /Factures payées par mois/);
  assert.match(scatterChart, /date d’émission/);
  assert.match(scatterChart, /<table className="sr-only">/);
});
