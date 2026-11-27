import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { summarizePaidInvoiceBubbles } from "./lib/charts/invoice-bubbles.js";

test("paid invoice bubbles group owner records by UTC issue date with exact cents", () => {
  const summary = summarizePaidInvoiceBubbles([
    { status: "paid", issuedOn: "2026-01-03T00:00:00Z", amount: "10.50" },
    { status: "paid", issuedOn: "2026-01-03T12:00:00Z", amount: "2.25" },
    { status: "pending", issuedOn: "2026-01-03T00:00:00Z", amount: "99.00" },
    { status: "paid", issuedOn: "2025-12-31T00:00:00Z", amount: "1.00" },
  ], 2026);
  assert.deepEqual(summary.points.map(({ date, cents, count }) => [date, cents, count]), [["2026-01-03", 1275n, 2]]);
});

test("bubble chart query is owner-scoped and chart has an accessible data table", async () => {
  const data = await readFile(new URL("./lib/charts/invoice-bubble-data.js", import.meta.url), "utf8");
  const chart = await readFile(new URL("./components/charts/PaidInvoiceBubbleChart.jsx", import.meta.url), "utf8");
  const page = await readFile(new URL("./app/(protected)/charts/apex-bubble/page.js", import.meta.url), "utf8");
  assert.match(data, /ownerId: user\.id/);
  assert.match(data, /status: "paid"/);
  assert.match(chart, /role="img" aria-label=/);
  assert.match(chart, /<table className="sr-only">/);
  assert.match(page, /getOwnedPaidInvoiceBubbles/);
});
