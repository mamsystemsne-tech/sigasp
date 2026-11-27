import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { selectProductTrendRange } from "./lib/products/creation-trend.js";

test("product trend brush returns an inclusive bounded UTC month range", () => {
  const counts = Array.from({ length: 12 }, (_, month) => month * 2);
  assert.deepEqual(selectProductTrendRange(counts, 3, 6), [
    { month: 3, count: 6 }, { month: 4, count: 8 }, { month: 5, count: 10 }, { month: 6, count: 12 },
  ]);
  assert.deepEqual(selectProductTrendRange(counts, -4, 20).map(({ month }) => month), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(selectProductTrendRange([], 3, 6), []);
});

test("brush chart is keyboard-controlled, announces its range, and uses the owner-scoped product trend", async () => {
  const page = await readFile(new URL("./app/(protected)/charts/apex-line/page.js", import.meta.url), "utf8");
  const chart = await readFile(new URL("./components/charts/ProductCreationBrushChart.jsx", import.meta.url), "utf8");
  const matrix = JSON.parse(await readFile(new URL("../../docs/migration/route-matrix.json", import.meta.url), "utf8"));

  assert.match(page, /ProductCreationBrushChart trend=\{productTrend\}/);
  assert.match(page, /getOwnedProductCreationTrend/);
  assert.match(chart, /type="range"/);
  assert.match(chart, /Premier mois de la période/);
  assert.match(chart, /Dernier mois de la période/);
  assert.match(chart, /aria-live="polite"/);
  assert.match(chart, /role="img" aria-label=/);
  assert.match(chart, /<table className="sr-only">/);
  assert.doesNotMatch(chart, /Math\.random|setInterval/);
  const route = matrix.routes.find(({ source_route }) => source_route === "/charts/apex-line");
  assert.match(route.validation, /MIG-185-owner-scoped-product-creation-range-brush/);
});
