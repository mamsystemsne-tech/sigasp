import { invoiceStatuses } from "@/lib/charts/invoice-statuses";

const labels = { paid: "Payées", pending: "En attente", draft: "Brouillons", void: "Annulées" };
const colors = { paid: "#059669", pending: "#f59e0b", draft: "#64748b", void: "#ef4444" };

export function InvoiceStatusPolarAreaChart({ summary }) {
  if (!summary) return <div className="flex min-h-[280px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Source de factures indisponible.</div>;
  const totals = Object.fromEntries(invoiceStatuses.map((status) => [status, summary.monthly.reduce((sum, month) => sum + month.statuses[status], 0)]));
  const max = Math.max(0, ...Object.values(totals));
  if (!max) return <div className="flex min-h-[280px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture enregistrée cette année.</div>;
  const cx = 150;
  const cy = 140;
  const maxRadius = 112;
  const wedges = invoiceStatuses.map((status, index) => {
    const radius = maxRadius * Math.sqrt(totals[status] / max);
    const start = (-90 + index * 90) * Math.PI / 180;
    const end = start + Math.PI / 2;
    const x1 = cx + Math.cos(start) * radius;
    const y1 = cy + Math.sin(start) * radius;
    const x2 = cx + Math.cos(end) * radius;
    const y2 = cy + Math.sin(end) * radius;
    return { status, radius, path: `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z` };
  });
  return <div className="grid min-w-0 gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
    <div role="img" aria-label={`Aire polaire du nombre de factures par statut en ${summary.year}`} className="rounded-sm bg-slate-50 p-3">
      <svg viewBox="0 0 300 280" className="mx-auto h-[280px] w-full max-w-[320px]" aria-hidden="true">
        {[0.25, 0.5, 0.75, 1].map((scale) => <circle key={scale} cx={cx} cy={cy} r={maxRadius * scale} fill="none" stroke="#cbd5e1" strokeDasharray="3 4" />)}
        {wedges.map(({ status, path, radius }) => radius ? <path key={status} d={path} fill={colors[status]} fillOpacity=".75" stroke="white" strokeWidth="2"><title>{`${labels[status]} : ${totals[status]}`}</title></path> : null)}
      </svg>
    </div>
    <table className="w-full text-left text-sm"><caption className="sr-only">Factures par statut dans l aire polaire, {summary.year}</caption><thead><tr><th scope="col" className="pb-2 text-xs text-slate-500">Statut</th><th scope="col" className="pb-2 text-right text-xs text-slate-500">Nombre</th><th scope="col" className="pb-2 text-right text-xs text-slate-500">Rayon relatif</th></tr></thead><tbody>{invoiceStatuses.map((status) => <tr key={status} className="border-t border-slate-100"><th scope="row" className="py-2 font-medium text-slate-700">{labels[status]}</th><td className="py-2 text-right tabular-nums text-slate-600">{totals[status]}</td><td className="py-2 text-right tabular-nums text-slate-600">{Math.round(Math.sqrt(totals[status] / max) * 100)}%</td></tr>)}</tbody></table>
  </div>;
}
