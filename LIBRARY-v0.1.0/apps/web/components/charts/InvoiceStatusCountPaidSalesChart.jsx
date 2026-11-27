const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const usd = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

export function InvoiceStatusCountPaidSalesChart({ statusSummary, sales }) {
  if (!statusSummary || !sales) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Source de factures indisponible.</div>;
  const values = statusSummary.monthly.map((month, index) => ({
    month: month.month,
    count: Object.values(month.statuses).reduce((sum, count) => sum + count, 0),
    cents: sales.monthlyCents[index]?.cents ?? 0n,
  }));
  if (!values.some(({ count, cents }) => count > 0 || cents > 0n)) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture enregistrée cette année.</div>;
  const width = 600;
  const height = 220;
  const left = 28;
  const right = width - 28;
  const top = 18;
  const bottom = height - 32;
  const maxCount = Math.max(1, ...values.map(({ count }) => count));
  const maxCents = values.reduce((max, value) => value.cents > max ? value.cents : max, 1n);
  const points = values.map((value, index) => ({
    ...value,
    x: left + (index * (right - left)) / 11,
    countY: bottom - (value.count / maxCount) * (bottom - top),
    salesY: bottom - Number((value.cents * 10000n) / maxCents) / 10000 * (bottom - top),
  }));
  const line = points.map(({ x, salesY }, index) => `${index ? "L" : "M"} ${x} ${salesY}`).join(" ");
  return <div>
    <div role="img" aria-label={`Nombres de factures et montants payés par mois en ${statusSummary.year}`} className="overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <div className="mb-2 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-600"><span className="inline-flex items-center gap-2"><span className="size-2.5 bg-violet-300" aria-hidden="true" />Factures émises</span><span className="inline-flex items-center gap-2"><span className="h-0.5 w-3 bg-cyan-600" aria-hidden="true" />Montant payé</span></div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[210px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => <line key={index} x1={left} x2={right} y1={top + index * ((bottom - top) / 3)} y2={top + index * ((bottom - top) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {points.map((point) => <rect key={`count-${point.month}`} x={point.x - 14} y={point.countY} width="28" height={bottom - point.countY} rx="2" fill="#c4b5fd"><title>{`${monthFormatter.format(new Date(Date.UTC(statusSummary.year, point.month, 1)))}: ${point.count} facture(s)`}</title></rect>)}
        <path d={line} fill="none" stroke="#0891b2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {points.map((point) => <circle key={`sales-${point.month}`} cx={point.x} cy={point.salesY} r="3" fill="#0891b2"><title>{usd.format(Number(point.cents) / 100)}</title></circle>)}
      </svg>
      <ol className="grid grid-cols-12 gap-1 text-center text-[10px] text-slate-500" aria-hidden="true">{points.map((point) => <li key={point.month}>{monthFormatter.format(new Date(Date.UTC(statusSummary.year, point.month, 1))).replace(".", "")}</li>)}</ol>
    </div>
    <table className="sr-only"><caption>Nombre de factures émises et montants payés par mois en {statusSummary.year}</caption><thead><tr><th scope="col">Mois</th><th scope="col">Nombre de factures</th><th scope="col">Montant payé USD</th></tr></thead><tbody>{points.map((point) => <tr key={`row-${point.month}`}><th scope="row">{monthFormatter.format(new Date(Date.UTC(statusSummary.year, point.month, 1)))}</th><td>{point.count}</td><td>{usd.format(Number(point.cents) / 100)}</td></tr>)}</tbody></table>
  </div>;
}
