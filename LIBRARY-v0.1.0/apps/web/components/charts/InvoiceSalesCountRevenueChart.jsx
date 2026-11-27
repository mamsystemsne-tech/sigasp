const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const currency = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });
const monthLabel = ({ year, month }) => monthFormatter.format(new Date(Date.UTC(year, month, 1))).replace(".", "");

export function InvoiceSalesCountRevenueChart({ data }) {
  if (!data?.months?.some(({ count }) => count > 0)) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture payée sur les six derniers mois.</div>;
  const width = 600;
  const height = 220;
  const left = 28;
  const right = width - 28;
  const top = 18;
  const bottom = height - 32;
  const maxCount = Math.max(1, ...data.months.map(({ count }) => count));
  const maxCents = data.months.reduce((max, month) => month.cents > max ? month.cents : max, 1n);
  const points = data.months.map((month, index) => ({
    ...month,
    x: left + (index * (right - left)) / (data.months.length - 1),
    countY: bottom - (month.count / maxCount) * (bottom - top),
    amountY: bottom - Number((month.cents * 10000n) / maxCents) / 10000 * (bottom - top),
  }));
  const line = points.map(({ x, amountY }, index) => `${index ? "L" : "M"} ${x} ${amountY}`).join(" ");
  return <div>
    <div role="img" aria-label={`Nombre et montants USD des factures payées par mois sur six mois en ${data.year}`} className="overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-600"><span className="inline-flex items-center gap-2"><span className="size-2.5 bg-violet-300" aria-hidden="true" />Factures payées</span><span className="inline-flex items-center gap-2"><span className="h-0.5 w-3 bg-cyan-600" aria-hidden="true" />Montant USD</span></div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[210px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((lineIndex) => <line key={lineIndex} x1={left} x2={right} y1={top + lineIndex * ((bottom - top) / 3)} y2={top + lineIndex * ((bottom - top) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {points.map((point) => <rect key={`${point.year}-${point.month}`} x={point.x - 16} y={point.countY} width="32" height={bottom - point.countY} rx="2" fill="#c4b5fd"><title>{`${monthLabel(point)}: ${point.count} facture(s)`}</title></rect>)}
        <path d={line} fill="none" stroke="#0891b2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {points.map((point) => <circle key={`amount-${point.year}-${point.month}`} cx={point.x} cy={point.amountY} r="3.5" fill="#0891b2"><title>{`${monthLabel(point)}: ${currency.format(Number(point.cents) / 100)}`}</title></circle>)}
      </svg>
      <ol className="grid grid-cols-6 gap-1 text-center text-[10px] text-slate-500" aria-hidden="true">{points.map((point) => <li key={`${point.year}-${point.month}`}>{monthLabel(point)}</li>)}</ol>
    </div>
    <table className="sr-only"><caption>Nombre et montant des factures payees par mois</caption><thead><tr><th scope="col">Mois</th><th scope="col">Nombre de factures payees</th><th scope="col">Montant USD</th></tr></thead><tbody>{points.map((point) => <tr key={`row-${point.year}-${point.month}`}><th scope="row">{monthLabel(point)} {point.year}</th><td>{point.count}</td><td>{currency.format(Number(point.cents) / 100)}</td></tr>)}</tbody></table>
  </div>;
}
