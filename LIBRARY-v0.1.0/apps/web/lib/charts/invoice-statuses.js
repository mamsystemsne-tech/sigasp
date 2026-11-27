export const invoiceStatuses = ["paid", "pending", "draft", "void"];

export function summarizeInvoiceStatusesByMonth(invoices, year) {
  const monthly = Array.from({ length: 12 }, (_, month) => ({
    month,
    statuses: Object.fromEntries(invoiceStatuses.map((status) => [status, 0])),
  }));
  for (const invoice of invoices) {
    const date = new Date(invoice.issuedOn);
    if (date.getUTCFullYear() !== year || !invoiceStatuses.includes(invoice.status)) continue;
    monthly[date.getUTCMonth()].statuses[invoice.status] += 1;
  }
  return { year, monthly };
}

export function summarizeInvoicePaidShare(summary) {
  if (!summary) return null;
  const totals = summary.monthly.reduce((result, month) => {
    for (const [status, count] of Object.entries(month.statuses)) result[status] = (result[status] || 0) + count;
    return result;
  }, {});
  const total = Object.values(totals).reduce((sum, count) => sum + count, 0);
  const paid = totals.paid || 0;
  return { year: summary.year, paid, total, percentage: total ? Math.round((paid / total) * 100) : null };
}

export function getMonthlyInvoiceTotals(summary) {
  if (!summary?.monthly) return [];
  return summary.monthly.map(({ month, statuses }) => ({
    month,
    total: invoiceStatuses.reduce((sum, status) => sum + (statuses[status] ?? 0), 0),
  }));
}
