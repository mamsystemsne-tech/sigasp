import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(root, "../..");

test("Apex line route follows Gull HTML structure without presenting demo data", async () => {
  const page = await readFile(path.join(root, "app/(protected)/charts/apex-line/page.js"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/charts.apexLineCharts.html"), "utf8");
  const script = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/apexChart.script.js"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /<h1>ApexCharts<\/h1>/);
  for (const title of [
    "Basic line chart",
    "Line with data Label",
    "Zoomable timeseries chart",
    "Gradient Line Chart",
    "Real time Line chart",
    "Dashed Line Chart",
    "Brush Line chart",
  ]) {
    assert.ok(source.toLowerCase().includes(title.toLowerCase()), `missing Gull source title: ${title}`);
  }
  assert.match(page, /const charts = \[/);
  assert.equal((source.match(/class="card-title"/g) ?? []).length, 8);
  assert.equal((page.match(/^  "[^"]+",?$/gm) ?? []).length, 8);
  assert.match(page, /const headingId = `apex-line-chart-\$\{index \+ 1\}`/);
  assert.match(page, /aria-labelledby=\{headingId\}/);
  assert.match(page, /InvoiceSalesLineChart/);
  assert.match(page, /InvoiceSalesZoomChart/);
  assert.match(page, /charts\[2\] = "Paid invoice zoom/);
  assert.match(page, /getSixMonthInvoiceSales/);
  assert.match(page, /getPaidInvoiceSalesSummary/);
  assert.match(page, /ProductCreationTrendChart/);
  assert.match(page, /ProductCreationBrushChart/);
  assert.match(page, /getOwnedProductCreationTrend/);
  assert.match(page, /charts\[1\] = "Product additions by month/);
  assert.match(page, /charts\[6\] = "Product creation range/);
  assert.match(page, /Aucune série disponible/);
  assert.match(page, /ne sont pas présentées comme des données réelles/);
  assert.doesNotMatch(page, /\b(?:10, 41, 35|28, 29, 33|Desktops|High - 2013|Low - 2013)\b/);
  assert.match(script, /series:\s*\[/);
  assert.match(shell, /label: "Rapports", href: "\/charts\/apex-line", icon: ChartNoAxesCombined, migrated: true/);

  const route = matrix.routes.find((item) => item.source_route === "/charts/apex-line");
  assert.equal(route.source_reference, "TEMPLATE/gull/html/src/charts.apexLineCharts.html");
  assert.equal(route.target_reference, "apps/web/app/(protected)/charts/apex-line/page.js");
  assert.equal(route.status, "migrated-partial-owner-scoped-invoice-sales-product-creation-brush-other-charts-pending");
  assert.match(route.validation, /MIG-183-owner-scoped-product-creation-trend/);
  assert.match(route.validation, /MIG-185-owner-scoped-product-creation-range-brush/);
  assert.match(route.validation, /MIG-203-owner-scoped-paid-invoice-rolling-six-month-and-year-zoom-panel-index-2/);
});

test("Apex line route is protected by the server-side application layout", async () => {
  const layout = await readFile(path.join(root, "app/(protected)/layout.js"), "utf8");
  assert.match(layout, /getRequestSessionUser/);
  assert.match(layout, /redirect\("\/login\?reason=unauthenticated"\)/);
});

test("Apex radar route follows Gull HTML without randomized demonstration series", async () => {
  const page = await readFile(path.join(root, "app/(protected)/charts/apex-radar/page.js"), "utf8");
  const source = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/charts.apexRadarCharts.html"), "utf8");
  const script = await readFile(path.join(projectRoot, "TEMPLATE/gull/html/src/assets/js/apexRadarChart.script.js"), "utf8");
  const shell = await readFile(path.join(root, "components/layout/AppShell.jsx"), "utf8");
  const matrix = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8"));

  assert.match(source, /<h1>ApexCharts<\/h1>/);
  assert.match(source, /Basic Radar Chart/);
  assert.match(source, /Radar – Multiple Series/);
  assert.match(source, /Radar with Polygon-fill/);
  assert.equal((source.match(/class="card-title"/g) ?? []).length, 3);
  assert.match(source, /class="btn btn-primary updateRadar">Update<\/button>/);
  assert.match(page, /const charts = \[/);
  assert.equal((page.match(/^  "[^"]+",?$/gm) ?? []).length, 3);
  assert.equal((page.match(/<RadarPanel key=/g) ?? []).length, 1);
  assert.match(page, /Aucune série disponible/);
  assert.match(page, /ne sont pas présentées comme des données réelles/);
  assert.match(page, /const headingId = `apex-radar-chart-\$\{index \+ 1\}`/);
  assert.match(page, /aria-labelledby=\{headingId\}/);
  assert.match(script, /Math\.floor\(Math\.random\(\) \* 100\)/);
  assert.doesNotMatch(page, /Math\.random|Series 1|Series 2|Series 3|January|Sunday/);
  assert.match(shell, /label: "Graphiques radar", href: "\/charts\/apex-radar", icon: ChartNoAxesCombined, migrated: true/);

  const route = matrix.routes.find((item) => item.source_route === "/charts/apex-radar");
  assert.equal(route.source_reference, "TEMPLATE/gull/html/src/charts.apexRadarCharts.html");
  assert.equal(route.target_reference, "apps/web/app/(protected)/charts/apex-radar/page.js");
  assert.match(route.status, /migrated/);
});

test("all five Gull radar editions contain the same three panels and map to the owner-scoped target", async () => {
  const rootPath = path.join(projectRoot, "TEMPLATE/gull/html/src");
  const editions = ["charts.apexRadarCharts.html", ...[1, 2, 3, 4].map((layout) => `layout${layout}/charts.apexRadarCharts.html`)];
  const route = JSON.parse(await readFile(path.join(projectRoot, "docs/migration/route-matrix.json"), "utf8")).routes.find((item) => item.source_route === "/charts/apex-radar");
  const page = await readFile(path.join(root, "app/(protected)/charts/apex-radar/page.js"), "utf8");

  for (const sourcePath of editions) {
    const html = await readFile(path.join(rootPath, sourcePath), "utf8");
    assert.equal((html.match(/class="card-title"/g) ?? []).length, 3, sourcePath);
    assert.match(html, /Basic Radar Chart/, sourcePath);
    assert.match(html, /Radar\s*[–-]\s*Multiple Series/, sourcePath);
    assert.match(html, /Radar with Polygon-fill/, sourcePath);
  }

  assert.match(page, /<InvoiceStatusRadarChart summary=\{invoiceStatuses\}/);
  assert.match(page, /<InvoiceQuarterlyStatusRadarChart summary=\{invoiceStatuses\}/);
  assert.match(page, /<QuarterlyInvoiceSalesRadarChart summary=\{invoiceSales\}/);
  assert.equal(route.additional_source_references.length, 4);
});
