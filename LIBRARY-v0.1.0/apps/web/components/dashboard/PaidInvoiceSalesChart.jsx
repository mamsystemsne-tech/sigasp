const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const usdFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

const formatUsd = (cents) => usdFormatter.format(Number(cents) / 100);

export function PaidInvoiceSalesChart({ sales, heightClass = "h-[270px]" }) {
  if (!sales?.yearCount) {
    return <div className={`flex ${heightClass} flex-col items-center justify-center rounded-sm bg-slate-50 px-4 text-center`}>
      <p className="text-sm font-medium text-slate-600">Aucune facture émise cette année n’est marquée payée</p>
    </div>;
  }

  const maxCents = sales.monthlyCents.reduce((max, month) => month.cents > max ? month.cents : max, 0n);
  return (
    <div>
      <div role="img" aria-label={`Factures émises en ${sales.year} et actuellement marquées payées, total ${formatUsd(sales.yearCents)}`} className={`flex min-w-0 flex-col justify-end rounded-sm bg-slate-50/80 p-4 ${heightClass}`}>
        <div className="flex min-h-0 flex-1 items-end gap-1.5 border-b border-slate-200 sm:gap-2" aria-hidden="true">
          {sales.monthlyCents.map(({ month, cents }) => {
            const height = maxCents === 0n ? 0 : Math.max(4, Math.round(Number((cents * 100n) / maxCents)));
            return <div key={month} title={`${monthFormatter.format(new Date(Date.UTC(sales.year, month, 1)))} : ${formatUsd(cents)}`} className="flex min-w-0 flex-1 items-end justify-center">
              <span className="w-full max-w-8 rounded-t bg-violet-500" style={{ height: `${height}%` }} />
            </div>;
          })}
        </div>
        <ol className="mt-2 grid grid-cols-12 gap-1 text-center text-[10px] text-slate-400" aria-hidden="true">
          {sales.monthlyCents.map(({ month }) => <li key={month}>{monthFormatter.format(new Date(Date.UTC(sales.year, month, 1))).replace(".", "")}</li>)}
        </ol>
      </div>
      <table className="sr-only">
        <caption>Montants mensuels des factures émises en {sales.year} et actuellement marquées payées, en dollars américains</caption>
        <thead><tr><th scope="col">Mois</th><th scope="col">Total</th><th scope="col">Nombre de factures</th></tr></thead>
        <tbody>{sales.monthlyCents.map(({ month, cents, count }) => <tr key={month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(sales.year, month, 1)))}</th><td>{formatUsd(cents)}</td><td>{count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
