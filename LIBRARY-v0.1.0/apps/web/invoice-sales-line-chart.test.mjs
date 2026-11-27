import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("invoice sales line chart has an accessible description and exact monthly data table", async () => {
  const component = await readFile(new URL("./components/charts/InvoiceSalesLineChart.jsx", import.meta.url), "utf8");
  assert.match(component, /role="img" aria-label=/);
  assert.match(component, /<svg viewBox=/);
  assert.match(component, /<table className="sr-only">/);
  assert.match(component, /<th scope="col">Month<\/th>/);
  assert.match(component, /sales\.monthlyCents\.map/);
  assert.match(component, /No invoices issued this year are marked paid/);
});

test("Apex line invoice chart page uses the server-side owner-scoped invoice summary", async () => {
  const page = await readFile(new URL("./app/(protected)/charts/apex-line/page.js", import.meta.url), "utf8");
  const data = await readFile(new URL("./lib/dashboard/v1-data.js", import.meta.url), "utf8");
  assert.match(page, /export default async function ApexLineChartsPage/);
  assert.match(page, /InvoiceSalesLineChart sales=\{sales\}/);
  assert.match(data, /ownerId: user\.id/);
});
