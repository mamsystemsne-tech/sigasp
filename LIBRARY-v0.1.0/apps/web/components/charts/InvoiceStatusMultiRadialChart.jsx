import { invoiceStatuses } from "@/lib/charts/invoice-statuses";

const labels = { paid: "Payées", pending: "En attente", draft: "Brouillons", void: "Annulées" };
const colors = { paid: "#059669", pending: "#f59e0b", draft: "#64748b", void: "#ef4444" };

export function InvoiceStatusMultiRadialChart({ summary }) {
  if (!summary) return <p className="flex min-h-56 items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500">Source de factures indisponible.</p>;
  const totals = Object.fromEntries(invoiceStatuses.map((status) => [status, summary.monthly.reduce((sum, month) => sum + month.statuses[status], 0)]));
  const total = Object.values(totals).reduce((sum, count) => sum + count, 0);
  if (!total) return <div className="flex min-h-56 items-center justify-center rounded-sm bg-slate-50 px-4 text-center text-sm text-slate-500" role="status">Aucune facture enregistrée cette année.</div>;

  const circumference = 2 * Math.PI * 44;
  return <div className="grid min-w-0 gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
    <div role="img" aria-label={`Parts des factures par statut en ${summary.year}; ${invoiceStatuses.map((status) => `${labels[status]} ${Math.round((totals[status] / total) * 100)} %`).join(", ")}`} className="mx-auto grid size-56 grid-cols-2 place-items-center rounded-full bg-slate-50 p-3">
      {invoiceStatuses.map((status) => {
        const percentage = Math.round((totals[status] / total) * 100);
        const offset = circumference * (1 - percentage / 100);
        return <svg key={status} viewBox="0 0 100 100" className="size-24" aria-hidden="true">
          <circle cx="50" cy="50" r="38" fill="none" stroke="#e2e8f0" strokeWidth="9" />
          <circle cx="50" cy="50" r="38" fill="none" stroke={colors[status]} strokeWidth="9" strokeDasharray={circumference} strokeDashoffset={offset} transform="rotate(-90 50 50)" />
          <text x="50" y="48" textAnchor="middle" className="fill-slate-800 text-lg font-semibold">{percentage}%</text>
          <text x="50" y="63" textAnchor="middle" className="fill-slate-500 text-[7px]">{labels[status]}</text>
        </svg>;
      })}
    </div>
    <table className="w-full text-left text-sm"><caption className="sr-only">Factures par statut en {summary.year}</caption><thead><tr><th scope="col" className="pb-2 text-xs font-medium text-slate-500">Statut</th><th scope="col" className="pb-2 text-right text-xs font-medium text-slate-500">Nombre</th><th scope="col" className="pb-2 text-right text-xs font-medium text-slate-500">Part</th></tr></thead><tbody>{invoiceStatuses.map((status) => <tr key={status} className="border-t border-slate-100"><th scope="row" className="py-2 font-medium text-slate-700">{labels[status]}</th><td className="py-2 text-right tabular-nums text-slate-600">{totals[status]}</td><td className="py-2 text-right tabular-nums text-slate-600">{Math.round((totals[status] / total) * 100)}%</td></tr>)}</tbody><tfoot><tr className="border-t border-slate-200"><th scope="row" className="pt-2 font-semibold text-slate-800">Total</th><td className="pt-2 text-right font-semibold text-slate-800">{total}</td><td className="pt-2 text-right font-semibold text-slate-800">100%</td></tr></tfoot></table>
  </div>;
}
