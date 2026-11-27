const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const usdFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

export function InvoiceSalesSparkline({ sales }) {
  if (!sales?.yearCount) return <div className="flex min-h-24 items-center justify-center rounded-sm bg-slate-50 px-4 text-center" role="status"><p className="text-sm text-slate-600">Aucune facture payée cette année.</p></div>;
  const width = 360;
  const height = 88;
  const pad = 6;
  const max = sales.monthlyCents.reduce((value, item) => item.cents > value ? item.cents : value, 0n) || 1n;
  const points = sales.monthlyCents.map(({ month, cents, count }, index) => ({ month, cents, count, x: pad + index * ((width - pad * 2) / 11), y: height - pad - Number((cents * BigInt(height - pad * 2)) / max) }));
  const path = points.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
  return <div>
    <div role="img" aria-label={`Ventes payées cette année : ${usdFormatter.format(Number(sales.yearCents) / 100)}`} className="rounded-sm bg-slate-50 p-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-24 w-full" preserveAspectRatio="none" aria-hidden="true"><path d={path} fill="none" stroke="#7c3aed" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
    </div>
    <table className="sr-only"><caption>Ventes facturées et payées par mois, {sales.year}</caption><thead><tr><th scope="col">Mois</th><th scope="col">Montant</th><th scope="col">Factures</th></tr></thead><tbody>{points.map(({ month, cents, count }) => <tr key={month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(sales.year, month, 1)))}</th><td>{usdFormatter.format(Number(cents) / 100)}</td><td>{count}</td></tr>)}</tbody></table>
  </div>;
}
