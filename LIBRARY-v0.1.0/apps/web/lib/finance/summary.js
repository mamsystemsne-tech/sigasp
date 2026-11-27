function toCents(amount) {
  const value = typeof amount?.toFixed === "function" ? amount.toFixed(2) : String(amount);
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw new TypeError("Invoice amounts must be non-negative decimal values with at most two places.");
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
}

export function summarizeInvoiceFinance(invoices) {
  let paidRevenueCents = 0n;
  let paidCount = 0;
  let receivablesCents = 0n;
  let receivablesCount = 0;
  for (const invoice of invoices) {
    const cents = toCents(invoice.amount);
    if (invoice.status === "paid") {
      paidRevenueCents += cents;
      paidCount += 1;
    } else if (invoice.status === "pending") {
      receivablesCents += cents;
      receivablesCount += 1;
    }
  }
  return { paidRevenueCents, paidCount, receivablesCents, receivablesCount };
}
