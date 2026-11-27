function toCents(amount) {
  const value = typeof amount?.toFixed === "function" ? amount.toFixed(2) : String(amount);
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw new TypeError("Invoice amounts must be decimal values with at most two places.");
  const cents = BigInt(match[2]) * 100n + BigInt((match[3] ?? "").padEnd(2, "0"));
  return match[1] ? -cents : cents;
}

export function getInvoiceCandlestickStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29));
}

export function summarizeInvoiceCandlesticks(invoices) {
  const ordered = [...invoices].filter((invoice) => invoice.createdAt instanceof Date && Number.isFinite(invoice.createdAt.getTime()))
    .sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime() || left.id.localeCompare(right.id));
  const daily = new Map();

  for (const invoice of ordered) {
    const date = invoice.createdAt.toISOString().slice(0, 10);
    const cents = toCents(invoice.amount);
    const candle = daily.get(date);
    if (!candle) {
      daily.set(date, { date, openCents: cents, highCents: cents, lowCents: cents, closeCents: cents, count: 1 });
      continue;
    }
    candle.highCents = cents > candle.highCents ? cents : candle.highCents;
    candle.lowCents = cents < candle.lowCents ? cents : candle.lowCents;
    candle.closeCents = cents;
    candle.count += 1;
  }

  return [...daily.values()];
}
