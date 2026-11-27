import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { summarizeInvoiceFinance } from "./lib/finance/summary.js";

test("finance summary totals pending receivables and paid billed revenue in cents", () => {
  assert.deepEqual(summarizeInvoiceFinance([
    { status: "pending", amount: "120.45" },
    { status: "pending", amount: "0.55" },
    { status: "paid", amount: "20.10" },
    { status: "draft", amount: "900.00" },
    { status: "void", amount: "500.00" },
  ]), { paidRevenueCents: 2010n, paidCount: 1, receivablesCents: 12100n, receivablesCount: 2 });
});

test("finance summary keeps empty amounts at zero", () => {
  assert.deepEqual(summarizeInvoiceFinance([]), { paidRevenueCents: 0n, paidCount: 0, receivablesCents: 0n, receivablesCount: 0 });
});

test("finance records are queried for the authenticated owner and only financial invoice states", async () => {
  const data = await readFile(new URL("./lib/finance/data.js", import.meta.url), "utf8");
  assert.match(data, /getRequestSessionUser/);
  assert.match(data, /ownerId: user\.id/);
  assert.match(data, /status: \{ in: \["paid", "pending"\] \}/);
});
