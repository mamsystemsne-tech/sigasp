const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const usd = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

export function InvoiceSalesHorizontalBarChart({ sales }) {
  if (!sales?.yearCount) return <div className="flex min-h-[300px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture payée cette année.</div>;
  const width = 600;
  const left = 72;
  const right = width - 18;
  const rowHeight = 28;
  const maxCents = sales.monthlyCents.reduce((max, month) => month.cents > max ? month.cents : max, 1n);
  const bars = sales.monthlyCents.map(({ month, cents, count }) => ({
    month,
    cents,
    count,
    y: month * rowHeight + 4,
    width: Number((cents * 10000n) / maxCents) / 10000 * (right - left),
  }));
  return <div>
    <div role="img" aria-label={`Montant des factures payées par mois en ${sales.year}`} className="overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${rowHeight * 12 + 8}`} className="h-[360px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((line) => <line key={line} x1={left + line * ((right - left) / 3)} x2={left + line * ((right - left) / 3)} y1="0" y2={rowHeight * 12} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {bars.map((bar) => <g key={bar.month}><text x={left - 8} y={bar.y + 14} textAnchor="end" className="fill-slate-500 text-[10px]">{monthFormatter.format(new Date(Date.UTC(sales.year, bar.month, 1))).replace(".", "")}</text><rect x={left} y={bar.y} width={bar.width} height="18" rx="2" fill="#7c3aed"><title>{`${usd.format(Number(bar.cents) / 100)} · ${bar.count} facture(s)`}</title></rect></g>)}
      </svg>
    </div>
    <table className="sr-only"><caption>Montants mensuels des factures payees en {sales.year}</caption><thead><tr><th scope="col">Mois</th><th scope="col">Montant USD</th><th scope="col">Nombre de factures</th></tr></thead><tbody>{bars.map((bar) => <tr key={bar.month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(sales.year, bar.month, 1)))}</th><td>{usd.format(Number(bar.cents) / 100)}</td><td>{bar.count}</td></tr>)}</tbody></table>
  </div>;
}
