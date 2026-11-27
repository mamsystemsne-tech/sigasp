import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { summarizeProductCategories } from "./lib/products/category-summary.js";

test("product category summary merges blank and trimmed labels without losing counts", () => {
  assert.deepEqual(summarizeProductCategories([
    { category: " Audio ", _count: { _all: 2 } },
    { category: "Audio", _count: { _all: 3 } },
    { category: "", _count: { _all: 1 } },
    { category: null, _count: { _all: 2 } },
    { category: "Ignored", _count: { _all: 0 } },
  ]), {
    categories: [{ category: "Audio", count: 5 }, { category: "Sans catégorie", count: 3 }],
    total: 8,
  });
});

test("pie page keeps Gull's pie, donut, and monochrome panels distinct and owner-scoped", async () => {
  const page = await readFile(new URL("./app/(protected)/charts/apex-pie-donut/page.js", import.meta.url), "utf8");
  const data = await readFile(new URL("./lib/products/data.js", import.meta.url), "utf8");
  const chartPage = await readFile(new URL("./components/charts/ApexChartPage.jsx", import.meta.url), "utf8");
  const chart = await readFile(new URL("./components/charts/ProductCategoryPieChart.jsx", import.meta.url), "utf8");
  const project = new URL("../../docs/migration/route-matrix.json", import.meta.url);
  const matrix = JSON.parse(await readFile(project, "utf8"));

  assert.match(page, /invoiceStatusPiePanelIndex=\{0\}/);
  assert.match(page, /invoiceStatusDonutPanelIndex=\{1\}/);
  assert.match(page, /productCategoryPanelIndices=\{\[2, 3, 4\]\}/);
  assert.match(data, /by: \["category"\]/);
  assert.match(data, /where: \{ ownerId: user\.id \}/);
  assert.match(chartPage, /hasInvoiceStatusPie \|\| hasInvoiceStatusDonut/);
  assert.match(chartPage, /variant=\{hasInvoiceStatusDonut \? "donut" : "pie"\}/);
  assert.match(chart, /role="img" aria-label=/);
  assert.match(chart, /<table className="sr-only">/);
  assert.match(chart, /summary\.categories/);
  assert.match(chart, /tabIndex=\{summary\.categories\.length > 5 \? 0 : undefined\}/);
  assert.match(chart, /focus-visible:outline-violet-700/);
  assert.match(chart, /variant === "pattern-donut"/);
  assert.match(chart, /variant.endsWith\("donut"\)/);
  const route = matrix.routes.find(({ source_route }) => source_route === "/charts/apex-pie-donut");
  assert.equal(route.target_route, "/charts/apex-pie-donut");
  assert.match(route.status, /product-category/);
  assert.match(route.validation, /MIG-184-owner-scoped-product-category-panels-2-3-4/);
});
