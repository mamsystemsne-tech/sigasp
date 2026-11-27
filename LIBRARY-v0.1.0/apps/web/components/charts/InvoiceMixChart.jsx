const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const moneyFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

const formatMoney = (cents) => moneyFormatter.format(Number(cents) / 100);

export function InvoiceMixChart({ sales, invoiceStatusByMonth, variant }) {
  if (!sales?.monthlyCents || !invoiceStatusByMonth?.monthly) return <p className="flex min-h-[220px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500">Les séries de factures sont indisponibles.</p>;

  const width = 600;
  const baseline = 170;
  const chartHeight = 130;
  const padding = 28;
  const months = invoiceStatusByMonth.monthly.map(({ month, statuses }, index) => {
    const paid = sales.monthlyCents[index];
    const total = Object.values(statuses).reduce((sum, count) => sum + count, 0);
    return { month, statuses, paidCount: paid?.count ?? 0, paidCents: paid?.cents ?? 0n, total, other: Math.max(0, total - (statuses.paid ?? 0)) };
  });
  const maxCount = Math.max(1, ...months.map(({ total, paidCount, other }) => Math.max(total, paidCount + other)));
  const maxCents = months.reduce((max, { paidCents }) => paidCents > max ? paidCents : max, 0n) || 1n;
  const xFor = (index) => padding + ((width - padding * 2) * index) / Math.max(1, months.length - 1);
  const yCount = (count) => baseline - (count / maxCount) * chartHeight;
  const yMoney = (cents) => baseline - (Number(cents * 10000n / maxCents) / 10000) * chartHeight;
  const revenuePoints = months.map(({ paidCents }, index) => ({ x: xFor(index), y: yMoney(paidCents), paidCents }));
  const revenuePath = revenuePoints.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
  const totalPoints = months.map(({ total }, index) => ({ x: xFor(index), y: yCount(total) }));
  const areaPath = `${totalPoints.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ")} L ${totalPoints.at(-1).x} ${baseline} L ${totalPoints[0].x} ${baseline} Z`;

  return <div>
    <div role="img" aria-label={`Graphique combiné des factures de ${invoiceStatusByMonth.year} : montants payés, nombres payés et nombres totaux`} className="rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} 205`} className="h-[220px] w-full" preserveAspectRatio="none" aria-hidden="true">
        <text x={padding} y="13" fontSize="9" fill="#64748b">Volume (factures)</text>
        <text x={width - padding} y="13" textAnchor="end" fontSize="9" fill="#64748b">Montant (USD)</text>
        {[0, 1, 2, 3].map((line) => <line key={line} x1={padding} x2={width - padding} y1={baseline - (line * chartHeight) / 3} y2={baseline - (line * chartHeight) / 3} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {(variant === "line-area" || variant === "line-column-area") && <path d={areaPath} fill="#0ea5e9" fillOpacity=".2" />}
        {months.map(({ month, paidCount, other }, index) => {
          const x = xFor(index);
          if (variant === "multiple-y") return <g key={month}>
            <rect x={x - 9} y={yCount(paidCount)} width="8" height={baseline - yCount(paidCount)} fill="#7c3aed"><title>{`${monthFormatter.format(new Date(Date.UTC(invoiceStatusByMonth.year, month, 1)))} · factures payées ${paidCount}`}</title></rect>
            <rect x={x + 1} y={yCount(other)} width="8" height={baseline - yCount(other)} fill="#0ea5e9"><title>{`${monthFormatter.format(new Date(Date.UTC(invoiceStatusByMonth.year, month, 1)))} · autres statuts ${other}`}</title></rect>
          </g>;
          if (variant === "line-column" || variant === "line-column-area") return <rect key={month} x={x - 8} y={yCount(paidCount)} width="16" height={baseline - yCount(paidCount)} rx="1" fill="#7c3aed"><title>{`${monthFormatter.format(new Date(Date.UTC(invoiceStatusByMonth.year, month, 1)))} · factures payées ${paidCount}`}</title></rect>;
          return null;
        })}
        <path d={revenuePath} fill="none" stroke="#059669" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {revenuePoints.map(({ x, y, paidCents }, index) => <circle key={index} cx={x} cy={y} r="3" fill="#059669"><title>{`${monthFormatter.format(new Date(Date.UTC(invoiceStatusByMonth.year, months[index].month, 1)))} · ventes payées ${formatMoney(paidCents)}`}</title></circle>)}
        {months.map(({ month }, index) => <text key={month} x={xFor(index)} y="197" textAnchor="middle" fontSize="9" fill="#64748b">{monthFormatter.format(new Date(Date.UTC(invoiceStatusByMonth.year, month, 1))).replace(".", "")}</text>)}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-slate-600">
        {((variant === "multiple-y") ? [["#7c3aed", "Factures payées"], ["#0ea5e9", "Autres statuts"]] : [["#7c3aed", "Factures payées"]]).map(([color, label]) => <span key={label} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ backgroundColor: color }} aria-hidden="true" />{label}</span>)}
        {(variant === "line-area" || variant === "line-column-area") && <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-sky-500/40" aria-hidden="true" />Total des factures</span>}
        <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 bg-emerald-600" aria-hidden="true" />Montants payés</span>
      </div>
    </div>
    <table className="sr-only"><caption>Factures et ventes mensuelles de {invoiceStatusByMonth.year}</caption>
      <thead><tr><th scope="col">Mois</th><th scope="col">Montants payés</th><th scope="col">Factures payées</th><th scope="col">Autres statuts</th><th scope="col">Toutes les factures reconnues</th></tr></thead>
      <tbody>{months.map(({ month, paidCents, paidCount, other, total }) => <tr key={month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(invoiceStatusByMonth.year, month, 1)))}</th><td>{formatMoney(paidCents)}</td><td>{paidCount}</td><td>{other}</td><td>{total}</td></tr>)}</tbody>
    </table>
  </div>;
}
