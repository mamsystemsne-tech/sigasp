import { getMonthlyInvoiceTotals, invoiceStatuses } from "@/lib/charts/invoice-statuses";

const labels = { paid: "Payées", pending: "En attente", draft: "Brouillons", void: "Annulées" };
const colors = { paid: "#059669", pending: "#f59e0b", draft: "#64748b", void: "#ef4444" };
const distributedColors = ["#6d28d9", "#0891b2", "#059669", "#d97706", "#db2777", "#4f46e5", "#0f766e", "#ea580c", "#7c3aed", "#0284c7", "#65a30d", "#c026d3"];
const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });

export function InvoiceStatusStackedColumnChart({ summary, variant = "stacked", idPrefix = "invoice-status-chart" }) {
  if (!summary) return <p className="flex min-h-[220px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500">Source de factures indisponible.</p>;

  const totals = getMonthlyInvoiceTotals(summary);
  const isTotalVariant = variant === "simple" || variant === "labels" || variant === "distributed";
  const maxCount = Math.max(1, ...summary.monthly.map(({ statuses }, index) => {
    if (variant === "grouped") return Math.max(...Object.values(statuses));
    if (isTotalVariant) return totals[index].total;
    return Object.values(statuses).reduce((total, count) => total + count, 0);
  }));
  const baseline = 180;
  const chartHeight = 140;
  const title = isTotalVariant ? "Nombre total de factures émises par mois" : "Nombre de factures émises par mois et par statut";

  return <div>
    <div role="img" aria-label={`${title} en ${summary.year}`} className="rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox="0 0 600 205" className="h-[220px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((line) => <line key={line} x1="18" x2="582" y1={30 + line * 50} y2={30 + line * 50} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {variant === "patterned" && <defs>{invoiceStatuses.map((status) => <pattern key={status} id={`${idPrefix}-${status}`} width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill={colors[status]} /><path d="M0 6L6 0" stroke="#fff" strokeOpacity=".7" strokeWidth="1" /></pattern>)}</defs>}
        {summary.monthly.map(({ month, statuses }, index) => {
          let stacked = 0;
          const x = 24 + (552 * index) / 12;
          if (isTotalVariant) {
            const count = totals[index].total;
            const barHeight = (count / maxCount) * chartHeight;
            const y = baseline - barHeight;
            const fill = variant === "distributed" ? distributedColors[month] : "#6d28d9";
            return <g key={month}>
              <rect x={x} y={y} width="24" height={barHeight} rx="2" fill={fill}><title>{`${monthFormatter.format(new Date(Date.UTC(summary.year, month, 1)))} : ${count} facture(s)`}</title></rect>
              {variant === "labels" && count > 0 && <text x={x + 12} y={Math.max(22, y - 4)} textAnchor="middle" fontSize="9" fill="#475569">{count}</text>}
            </g>;
          }
          return <g key={month}>{invoiceStatuses.map((status, statusIndex) => {
            const count = statuses[status];
            const barHeight = (count / maxCount) * chartHeight;
            const y = baseline - (variant === "grouped" ? barHeight : stacked + barHeight);
            const barX = x + (variant === "grouped" ? statusIndex * 6 : 0);
            stacked += barHeight;
            const fill = variant === "patterned" ? `url(#${idPrefix}-${status})` : colors[status];
            return count ? <rect key={status} x={barX} y={y} width={variant === "grouped" ? 5 : 24} height={barHeight} fill={fill}><title>{`${monthFormatter.format(new Date(Date.UTC(summary.year, month, 1)))} · ${labels[status]} : ${count}`}</title></rect> : null;
          })}</g>;
        })}
        {summary.monthly.map(({ month }, index) => <text key={`month-${month}`} x={24 + (552 * index) / 12 + 12} y="198" textAnchor="middle" fontSize="9" fill="#64748b">{monthFormatter.format(new Date(Date.UTC(summary.year, month, 1))).replace(".", "")}</text>)}
      </svg>
      {!isTotalVariant && <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-slate-600">{invoiceStatuses.map((status) => <span key={status} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ backgroundColor: colors[status] }} aria-hidden="true" />{labels[status]}</span>)}</div>}
    </div>
    <table className="sr-only"><caption>Nombre mensuel de factures par statut, émises en {summary.year}</caption>
      <thead><tr><th scope="col">Mois</th>{invoiceStatuses.map((status) => <th key={status} scope="col">{labels[status]}</th>)}<th scope="col">Total</th></tr></thead>
      <tbody>{summary.monthly.map(({ month, statuses }, index) => <tr key={month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(summary.year, month, 1)))} {summary.year}</th>{invoiceStatuses.map((status) => <td key={status}>{statuses[status]}</td>)}<td>{totals[index].total}</td></tr>)}</tbody>
    </table>
  </div>;
}
