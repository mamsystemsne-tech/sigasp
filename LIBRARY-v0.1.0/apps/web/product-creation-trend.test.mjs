import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { summarizeProductCreationTrend } from "./lib/products/creation-trend.js";

test("product creation trend counts UTC months through the current instant only", () => {
  const now = new Date("2026-03-01T00:00:00.000Z");
  const result = summarizeProductCreationTrend([
    { createdAt: new Date("2025-12-31T23:59:59.999Z") },
    { createdAt: new Date("2026-01-01T00:00:00.000Z") },
    { createdAt: new Date("2026-01-31T23:59:59.999Z") },
    { createdAt: new Date("2026-02-01T00:00:00.000Z") },
    { createdAt: now },
    { createdAt: new Date("2026-03-01T00:00:00.001Z") },
    { createdAt: "2026-02-10T00:00:00.000Z" },
    { createdAt: new Date("invalid") },
  ], now);

  assert.equal(result.year, 2026);
  assert.equal(result.total, 4);
  assert.deepEqual(result.monthlyCounts, [2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
});

test("product trend page uses the authenticated owner's creation dates and exposes an accessible table", async () => {
  const data = await readFile(new URL("./lib/products/data.js", import.meta.url), "utf8");
  const page = await readFile(new URL("./app/(protected)/charts/apex-line/page.js", import.meta.url), "utf8");
  const chart = await readFile(new URL("./components/charts/ProductCreationTrendChart.jsx", import.meta.url), "utf8");
  assert.match(data, /ownerId: user\.id, createdAt: \{ gte: yearStart, lte: now \}/);
  assert.match(data, /select: \{ createdAt: true \}/);
  assert.match(page, /getOwnedProductCreationTrend/);
  assert.match(chart, /role="img" aria-label=/);
  assert.match(chart, /<table className="sr-only">/);
  assert.match(chart, /<th scope="col">Produits créés<\/th>/);
  assert.match(chart, /Aucun produit créé cette année/);
});
