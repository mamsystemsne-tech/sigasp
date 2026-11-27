const dateFormatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" });
const amountFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

export function RecentPaidInvoicesTable({ invoices }) {
  if (!invoices) {
    return <p className="rounded-sm bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">Source de factures indisponible.</p>;
  }
  if (!invoices.length) {
    return <p className="rounded-sm bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">Aucune facture payée à afficher.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table aria-label="Factures payées récentes" className="w-full min-w-[620px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
            <th scope="col" className="px-3 py-3">Facture</th>
            <th scope="col" className="px-3 py-3">Client</th>
            <th scope="col" className="px-3 py-3">Date d’émission (UTC)</th>
            <th scope="col" className="px-3 py-3">Montant</th>
            <th scope="col" className="px-3 py-3">Statut</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.id} className="border-t border-slate-100">
              <th scope="row" className="px-3 py-3 font-medium text-slate-700">{invoice.number}</th>
              <td className="px-3 py-3 text-slate-600">{invoice.client}</td>
              <td className="px-3 py-3 tabular-nums text-slate-600">{dateFormatter.format(invoice.issuedOn)}</td>
              <td className="px-3 py-3 tabular-nums text-slate-600">{amountFormatter.format(Number(invoice.amount))}</td>
              <td className="px-3 py-3 text-slate-600">Payée</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
