import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { otherChartPages } from "./lib/charts/other-chart-pages.js";

const webRoot = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(webRoot, "../..");
const routeDefinitions = {
  chartjs: ["/charts/chartjs", "chartjs", 10],
  echarts: ["/charts/echarts", "echarts", 17],
  "toast-ui": ["/charts/toast-ui", "toast-ui", 2],
};

test("Chart.js, ECharts, and Toast UI preserve separate HTML source screens without demo data", async () => {
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));
  const component = await readFile(path.join(webRoot, "components/charts/LegacyChartPage.jsx"), "utf8");

  assert.match(component, /Aucune série disponible/);
  assert.match(component, /valeurs de démonstration Gull ne sont pas présentées comme des données réelles/);
  assert.match(component, /InvoiceSalesCountRevenueChart data=\{sixMonthCountRevenue\}/);
  const countRevenue = await readFile(path.join(webRoot, "components/charts/InvoiceSalesCountRevenueChart.jsx"), "utf8");
  assert.match(countRevenue, /month\.cents/);
  assert.match(countRevenue, /month\.count/);
  assert.match(countRevenue, /<table className="sr-only">/);
  assert.match(component, /InvoiceStatusStackedColumnChart summary=\{invoiceStatusByMonth\} variant="grouped"/);
  const invoiceStatuses = await readFile(path.join(webRoot, "components/charts/InvoiceStatusStackedColumnChart.jsx"), "utf8");
  assert.match(invoiceStatuses, /variant === "grouped"/);
  assert.match(component, /InvoiceSalesLineChart sales=\{chartJsAnnualSales\} variant="column"/);
  assert.match(component, /InvoiceSalesHorizontalBarChart sales=\{chartJsAnnualSales\}/);
  const horizontalBars = await readFile(path.join(webRoot, "components/charts/InvoiceSalesHorizontalBarChart.jsx"), "utf8");
  assert.match(horizontalBars, /sales\.monthlyCents/);
  assert.match(horizontalBars, /<table className="sr-only">/);
  assert.match(component, /InvoiceStatusCountPaidSalesChart statusSummary=\{chartJsStatusSummary\} sales=\{chartJsAnnualSales\}/);
  const combo = await readFile(path.join(webRoot, "components/charts/InvoiceStatusCountPaidSalesChart.jsx"), "utf8");
  assert.match(combo, /month\.statuses/);
  assert.match(combo, /sales\.monthlyCents/);
  assert.match(combo, /<table className="sr-only">/);
  assert.match(component, /InvoiceQuarterlyStatusRadarChart summary=\{chartJsStatusSummary\}/);
  assert.match(component, /InvoiceStatusPieChart summary=\{chartJsStatusSummary\} variant="donut"/);
  assert.match(component, /InvoiceStatusPieChart summary=\{chartJsStatusSummary\} \/>/);
  assert.match(component, /InvoiceStatusPolarAreaChart summary=\{chartJsStatusSummary\}/);
  const polarArea = await readFile(path.join(webRoot, "components/charts/InvoiceStatusPolarAreaChart.jsx"), "utf8");
  assert.match(polarArea, /Math\.sqrt\(totals\[status\] \/ max\)/);
  assert.match(polarArea, /<table className="w-full text-left text-sm">/);
  assert.match(component, /InvoiceStatusMonthlyLineChart summary=\{echartStatusSummary\}/);
  assert.match(component, /config\.library === "ECharts" && index === 2 && annualSales/);
  const monthlyLines = await readFile(path.join(webRoot, "components/charts/InvoiceStatusMonthlyLineChart.jsx"), "utf8");
  assert.match(monthlyLines, /invoiceStatuses\.map/);
  assert.match(monthlyLines, /<table className="sr-only">/);
  assert.match(component, /InvoiceStatusStackedAreaChart summary=\{echartStatusSummary\}/);
  const stackedArea = await readFile(path.join(webRoot, "components/charts/InvoiceStatusStackedAreaChart.jsx"), "utf8");
  assert.match(stackedArea, /cumulative\[index\] \+= statuses\[status\]/);
  assert.match(stackedArea, /<table className="sr-only">/);
  assert.match(stackedArea, /onPointerMove=\{pointerMonth\}/);
  assert.match(stackedArea, /<select value=\{selectedMonth\}/);
  assert.match(stackedArea, /aria-live="polite"/);
  assert.match(component, /config\.library === "ECharts" && index === 4 && annualSales/);
  assert.match(component, /config\.library === "ECharts" && index === 5 && echartStatusSummary/);
  assert.match(component, /config\.library === "ECharts" && index === 6 && annualSales && echartStatusSummary/);
  assert.match(component, /config\.library === "ECharts" && index === 7 && annualSales/);
  const zoomChart = await readFile(path.join(webRoot, "components/charts/InvoiceSalesZoomChart.jsx"), "utf8");
  assert.match(zoomChart, /aria-pressed=\{windowSize === size\}/);
  assert.match(zoomChart, /onClick=\{\(\) => setWindowSize\(size\)\}/);
  assert.match(zoomChart, /<table className="sr-only">/);
  assert.match(component, /config\.library === "ECharts" && index === 8 && echartStatusSummary/);
  assert.match(component, /config\.library === "ECharts" && index === 9 && echartStatusSummary/);
  assert.match(component, /config\.library === "ECharts" && index === 10 && annualSales/);
  assert.match(component, /config\.library === "ECharts" && index === 13 && annualSales/);
  assert.match(component, /config\.library === "ECharts" && index === 14 && echartStatusSummary/);
  assert.match(component, /config\.library === "ECharts" && index === 15 && echartStatusSummary/);
  assert.match(component, /config\.library === "ECharts" && index === 16 && echartInvoiceBubbles/);

  for (const [key, [routePath, slug, panelCount]] of Object.entries(routeDefinitions)) {
    const config = otherChartPages[key];
    const sourceReference = `TEMPLATE/gull/html/src/${config.source}`;
    const targetReference = `apps/web/app/(protected)/charts/${slug}/page.js`;
    const route = matrix.routes.find((entry) => entry.source_route === routePath);
    const source = await readFile(path.join(projectRoot, sourceReference), "utf8");
    const page = await readFile(path.join(webRoot, `app/(protected)/charts/${slug}/page.js`), "utf8");
    const sourcePanelCount = config.sourceKind === "canvas"
      ? (source.match(/<canvas\b/giu) ?? []).length
      : (source.match(/<div[^>]+id="[^"]+"/giu) ?? []).length - 1;

    assert.ok(route, `missing matrix entry for ${routePath}`);
    assert.equal(route.target_route, routePath);
    assert.equal(route.source_reference, sourceReference);
    assert.equal(route.target_reference, targetReference);
    assert.equal(route.status, key === "chartjs"
      ? "migrated-partial-owner-scoped-invoice-data-all-panels-visual-review-pending"
      : ["echarts", "toast-ui"].includes(key)
        ? "migrated-partial-owner-scoped-invoice-sales-chart-other-series-pending"
        : "migrated-structure-data-source-pending");
    assert.equal(config.panels.length, panelCount);
    assert.equal(sourcePanelCount, panelCount, `${sourceReference} panel inventory changed`);
    assert.match(page, /LegacyChartPage/);
    assert.doesNotMatch(page, /TEMPLATE\//);
    if (key === "echarts") {
      assert.match(page, /getPaidInvoiceSalesSummary/);
      const target = await readFile(path.join(webRoot, "components/charts/LegacyChartPage.jsx"), "utf8");
      assert.match(target, /annualSales/);
      assert.match(target, /InvoiceSalesLineChart sales=\{annualSales\} variant="column"/);
    }
    if (key === "toast-ui") {
      assert.match(page, /getPaidInvoiceSalesSummary/);
      const target = await readFile(path.join(webRoot, "components/charts/LegacyChartPage.jsx"), "utf8");
      assert.match(target, /InvoiceSalesLineChart sales=\{simpleSales\} variant="column"/);
    }
  }
});
