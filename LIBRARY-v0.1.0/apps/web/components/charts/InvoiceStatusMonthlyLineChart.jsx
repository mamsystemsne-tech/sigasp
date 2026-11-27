import { invoiceStatuses } from "@/lib/charts/invoice-statuses";

const labels = { paid: "Payées", pending: "En attente", draft: "Brouillons", void: "Annulées" };
const colors = { paid: "#059669", pending: "#f59e0b", draft: "#64748b", void: "#ef4444" };
const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });

export function InvoiceStatusMonthlyLineChart({ summary }) {
  if (!summary) return <div className="flex min-h-[260px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Source de factures indisponible.</div>;
  const max = Math.max(1, ...summary.monthly.flatMap((month) => Object.values(month.statuses)));
  if (!summary.monthly.some((month) => Object.values(month.statuses).some((count) => count > 0))) return <div className="flex min-h-[260px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture enregistrée cette année.</div>;
  const width = 600;
  const height = 230;
  const left = 30;
  const right = width - 18;
  const top = 20;
  const bottom = height - 34;
  const x = (month) => left + month * ((right - left) / 11);
  const y = (count) => bottom - (count / max) * (bottom - top);
  const lines = invoiceStatuses.map((status) => ({ status, path: summary.monthly.map(({ month, statuses }, index) => `${index ? "L" : "M"} ${x(month)} ${y(statuses[status])}`).join(" ") }));
  return <div>
    <div role="img" aria-label={`Évolution mensuelle du nombre de factures par statut en ${summary.year}`} className="overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[230px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => <line key={index} x1={left} x2={right} y1={top + index * ((bottom - top) / 3)} y2={top + index * ((bottom - top) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {lines.map(({ status, path }) => <path key={status} d={path} fill="none" stroke={colors[status]} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
        {summary.monthly.map(({ month }) => <text key={month} x={x(month)} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[9px]">{monthFormatter.format(new Date(Date.UTC(summary.year, month, 1))).replace(".", "")}</text>)}
      </svg>
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-slate-600">{invoiceStatuses.map((status) => <li key={status} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ backgroundColor: colors[status] }} aria-hidden="true" />{labels[status]}</li>)}</ul>
    </div>
    <table className="sr-only"><caption>Factures par statut et mois en {summary.year}</caption><thead><tr><th scope="col">Mois</th>{invoiceStatuses.map((status) => <th key={status} scope="col">{labels[status]}</th>)}</tr></thead><tbody>{summary.monthly.map(({ month, statuses }) => <tr key={month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(summary.year, month, 1)))}</th>{invoiceStatuses.map((status) => <td key={status}>{statuses[status]}</td>)}</tr>)}</tbody></table>
  </div>;
}
