import { invoiceStatuses } from "@/lib/charts/invoice-statuses";

const labels = { paid: "Payées", pending: "En attente", draft: "Brouillons", void: "Annulées" };
const colors = { paid: "#7c3aed", pending: "#f59e0b", draft: "#64748b", void: "#ef4444" };
const quarters = ["T1", "T2", "T3", "T4"];

export function InvoiceQuarterlyStatusRadarChart({ summary }) {
  if (!summary) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Source de factures indisponible.</div>;
  const values = Object.fromEntries(invoiceStatuses.map((status) => [status, quarters.map((_, quarter) => summary.monthly.slice(quarter * 3, quarter * 3 + 3).reduce((sum, month) => sum + month.statuses[status], 0))]));
  const max = Math.max(0, ...invoiceStatuses.flatMap((status) => values[status]));
  if (!max) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture enregistrée cette année.</div>;

  const center = 130;
  const radius = 82;
  const point = (axis, value) => {
    const angle = -Math.PI / 2 + axis * Math.PI / 2;
    const scale = value / max;
    return { x: center + Math.cos(angle) * radius * scale, y: center + Math.sin(angle) * radius * scale };
  };
  return <div className="flex min-w-0 flex-col gap-3">
    <div role="img" aria-label={`Factures par statut et trimestre en ${summary.year}`} className="min-w-0">
      <svg viewBox="0 0 260 260" className="mx-auto aspect-square w-full max-w-[340px]" aria-hidden="true">
        {[0.25, 0.5, 0.75, 1].map((scale) => <polygon key={scale} points={quarters.map((_, axis) => { const p = point(axis, max * scale); return `${p.x},${p.y}`; }).join(" ")} fill="none" stroke="#cbd5e1" />)}
        {quarters.map((quarter, axis) => { const end = point(axis, max); return <g key={quarter}><line x1={center} y1={center} x2={end.x} y2={end.y} stroke="#cbd5e1" /><text x={center + Math.cos(-Math.PI / 2 + axis * Math.PI / 2) * 105} y={center + Math.sin(-Math.PI / 2 + axis * Math.PI / 2) * 105 + 4} textAnchor="middle" className="fill-slate-600 text-[10px]">{quarter}</text></g>; })}
        {invoiceStatuses.map((status) => <polygon key={status} points={values[status].map((value, axis) => { const p = point(axis, value); return `${p.x},${p.y}`; }).join(" ")} fill={colors[status]} fillOpacity=".08" stroke={colors[status]} strokeWidth="2" />)}
      </svg>
    </div>
    <table className="w-full text-left text-xs"><caption className="sr-only">Factures par statut et trimestre en {summary.year}</caption><thead><tr><th scope="col" className="pb-2 text-slate-500">Statut</th>{quarters.map((quarter) => <th key={quarter} scope="col" className="pb-2 text-right text-slate-500">{quarter}</th>)}</tr></thead><tbody>{invoiceStatuses.map((status) => <tr key={status} className="border-t border-slate-100"><th scope="row" className="py-2 font-medium text-slate-700">{labels[status]}</th>{values[status].map((value, quarter) => <td key={quarter} className="py-2 text-right tabular-nums text-slate-600">{value}</td>)}</tr>)}</tbody></table>
  </div>;
}
