function toCents(amount) {
  const value = typeof amount?.toFixed === "function" ? amount.toFixed(2) : String(amount);
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) throw new TypeError("Invoice amounts must be decimal values with at most two places.");
  return BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0"));
}

export function summarizePaidInvoiceScatter(invoices, year) {
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  return {
    year,
    points: invoices.flatMap((invoice) => {
      if (invoice.status !== "paid") return [];
      const issuedOn = new Date(invoice.issuedOn);
      const time = issuedOn.getTime();
      if (issuedOn.getUTCFullYear() !== year || time < start || time >= end) return [];
      return [{ id: invoice.id, date: new Date(Date.UTC(issuedOn.getUTCFullYear(), issuedOn.getUTCMonth(), issuedOn.getUTCDate())).toISOString().slice(0, 10), time, cents: toCents(invoice.amount) }];
    }).sort((a, b) => a.time - b.time || a.id.localeCompare(b.id)),
  };
}

export function summarizeMonthlyInvoiceScatter(sales) {
  if (!Array.isArray(sales?.monthlyCents)) return [];
  return sales.monthlyCents.map(({ month, count, cents }) => ({ month, count, cents }));
}
