import { invoiceStatuses } from "@/lib/charts/invoice-statuses";

const labels = { paid: "Payées", pending: "En attente", draft: "Brouillons", void: "Annulées" };
const colors = { paid: "#059669", pending: "#f59e0b", draft: "#64748b", void: "#ef4444" };

export function InvoiceStatusPieChart({ summary, variant = "pie" }) {
  if (!summary) return <p className="flex min-h-56 items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500">Source de factures indisponible.</p>;
  const totals = Object.fromEntries(invoiceStatuses.map((status) => [status, summary.monthly.reduce((sum, month) => sum + month.statuses[status], 0)]));
  const total = Object.values(totals).reduce((sum, count) => sum + count, 0);
  if (!total) return <div className="flex min-h-56 items-center justify-center rounded-sm bg-slate-50 px-4 text-center text-sm text-slate-500" role="status">Aucune facture enregistrée cette année.</div>;

  let current = 0;
  const stops = invoiceStatuses.flatMap((status) => {
    const start = current;
    current += (totals[status] / total) * 100;
    return totals[status] ? [`${colors[status]} ${start}% ${current}%`] : [];
  });
  const background = `conic-gradient(${stops.join(", ")})`;
  return <div className="grid min-w-0 gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
    <div role="img" aria-label={`${variant === "donut" ? "Proportion" : "Répartition"} des factures par statut en ${summary.year}, ${total} factures`} className="relative mx-auto size-52 rounded-full border border-slate-100" style={{ background }}>
      {variant === "donut" && <div className="absolute inset-[27%] flex flex-col items-center justify-center rounded-full bg-white text-center"><strong className="text-2xl text-slate-800">{total}</strong><span className="text-[10px] text-slate-500">factures</span></div>}
    </div>
    <ul className="space-y-3" aria-label="Légende des statuts de facture">{invoiceStatuses.map((status) => <li key={status} className="flex items-center justify-between gap-3 text-sm"><span className="inline-flex items-center gap-2 text-slate-600"><span className="size-3 rounded-sm" style={{ backgroundColor: colors[status] }} aria-hidden="true" />{labels[status]}</span><strong className="text-slate-800">{totals[status]}</strong></li>)}</ul>
    <table className="sr-only"><caption>Factures par statut en {summary.year}</caption><thead><tr><th scope="col">Statut</th><th scope="col">Nombre</th></tr></thead><tbody>{invoiceStatuses.map((status) => <tr key={status}><th scope="row">{labels[status]}</th><td>{totals[status]}</td></tr>)}</tbody><tfoot><tr><th scope="row">Total</th><td>{total}</td></tr></tfoot></table>
  </div>;
}
