import { invoiceStatuses } from "@/lib/charts/invoice-statuses";

const labels = { paid: "Payées", pending: "En attente", draft: "Brouillons", void: "Annulées" };
const colors = { paid: "#7c3aed", pending: "#f59e0b", draft: "#64748b", void: "#ef4444" };

export function InvoiceStatusRadarChart({ summary }) {
  if (!summary) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Source de factures indisponible.</div>;
  const totals = Object.fromEntries(invoiceStatuses.map((status) => [status, summary.monthly.reduce((sum, month) => sum + month.statuses[status], 0)]));
  const max = Math.max(0, ...Object.values(totals));
  if (!max) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture enregistrée cette année.</div>;
  const center = 130;
  const radius = 78;
  const point = (index, scale) => {
    const angle = (-Math.PI / 2) + (index * Math.PI / 2);
    return `${center + Math.cos(angle) * radius * scale},${center + Math.sin(angle) * radius * scale}`;
  };
  const values = invoiceStatuses.map((status, index) => ({ status, value: totals[status], index }));
  const polygon = values.map(({ value, index }) => point(index, value / max)).join(" ");
  return <div className="flex min-w-0 flex-col gap-3">
    <div role="img" aria-label={`Nombre de factures par statut en ${summary.year}`} className="min-w-0">
      <svg viewBox="0 0 260 260" className="mx-auto aspect-square w-full max-w-[340px]" aria-hidden="true">
        {[0.25, 0.5, 0.75, 1].map((scale) => <polygon key={scale} points={values.map((item) => point(item.index, scale)).join(" ")} fill="none" stroke="#cbd5e1" strokeWidth="1" />)}
        {values.map(({ status, index }) => <line key={status} x1={center} y1={center} x2={point(index, 1).split(",")[0]} y2={point(index, 1).split(",")[1]} stroke="#cbd5e1" />)}
        <polygon points={polygon} fill="#7c3aed" fillOpacity=".18" stroke="#7c3aed" strokeWidth="2" />
        {values.map(({ status, value, index }) => <circle key={status} cx={point(index, value / max).split(",")[0]} cy={point(index, value / max).split(",")[1]} r="3.5" fill={colors[status]} />)}
        <text x="130" y="20" textAnchor="middle" className="fill-slate-600 text-[10px]">Payées</text>
        <text x="242" y="133" textAnchor="end" className="fill-slate-600 text-[10px]">En attente</text>
        <text x="130" y="252" textAnchor="middle" className="fill-slate-600 text-[10px]">Brouillons</text>
        <text x="18" y="133" textAnchor="start" className="fill-slate-600 text-[10px]">Annulées</text>
      </svg>
    </div>
    <table className="w-full text-left text-sm"><caption className="sr-only">Factures par statut en {summary.year}</caption><thead><tr><th scope="col" className="pb-2 text-xs font-medium text-slate-500">Statut</th><th scope="col" className="pb-2 text-right text-xs font-medium text-slate-500">Nombre</th></tr></thead><tbody>{values.map(({ status, value }) => <tr key={status} className="border-t border-slate-100"><th scope="row" className="py-2 font-medium text-slate-600">{labels[status]}</th><td className="py-2 text-right text-slate-800">{value}</td></tr>)}</tbody></table>
  </div>;
}
