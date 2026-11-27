function amountToCents(amount) {
  const value = typeof amount?.toFixed === "function" ? amount.toFixed(2) : String(amount);
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw new TypeError("Invoice amounts must be decimal values with at most two places.");
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
}

export function summarizePaidInvoiceBubbles(invoices, year) {
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  const days = new Map();
  for (const invoice of invoices) {
    if (invoice.status !== "paid") continue;
    const issuedOn = new Date(invoice.issuedOn);
    const time = Date.UTC(issuedOn.getUTCFullYear(), issuedOn.getUTCMonth(), issuedOn.getUTCDate());
    if (time < start || time >= end) continue;
    const key = new Date(time).toISOString().slice(0, 10);
    const day = days.get(key) ?? { date: key, time, cents: 0n, count: 0 };
    day.cents += amountToCents(invoice.amount);
    day.count += 1;
    days.set(key, day);
  }
  return { year, points: [...days.values()].sort((a, b) => a.time - b.time).map(({ date, time, cents, count }) => ({ date, time, cents, count })) };
}
