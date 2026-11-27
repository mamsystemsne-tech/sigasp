function utcMonth(year, month) {
  return new Date(Date.UTC(year, month, 1));
}

function toCents(amount) {
  const value = typeof amount?.toFixed === "function" ? amount.toFixed(2) : String(amount);
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw new TypeError("Invoice amounts must be decimal values with at most two places.");
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
}

export function getSixMonthInvoiceRange(now = new Date()) {
  return utcMonth(now.getUTCFullYear(), now.getUTCMonth() - 5);
}

export function summarizeSixMonthInvoiceSales(invoices, now = new Date()) {
  const start = getSixMonthInvoiceRange(now);
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = utcMonth(start.getUTCFullYear(), start.getUTCMonth() + index);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth(), cents: 0n, count: 0 };
  });

  for (const invoice of invoices) {
    if (invoice.status !== "paid") continue;
    const issuedOn = new Date(invoice.issuedOn);
    const index = (issuedOn.getUTCFullYear() - start.getUTCFullYear()) * 12 + issuedOn.getUTCMonth() - start.getUTCMonth();
    if (index < 0 || index >= months.length || issuedOn > now) continue;
    months[index].cents += toCents(invoice.amount);
    months[index].count += 1;
  }

  return { months };
}
