const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const currencyFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });
const money = (cents) => currencyFormatter.format(Number(cents) / 100);
const label = ({ year, month }) => monthFormatter.format(new Date(Date.UTC(year, month, 1))).replace(".", "");

export function InvoiceSalesSixMonthChart({ data }) {
  if (!data?.months?.some(({ count }) => count > 0)) {
    return <div className="flex min-h-[250px] flex-col items-center justify-center rounded-sm bg-slate-50 px-4 text-center sm:min-h-[300px]" role="status"><p className="text-sm font-medium text-slate-600">Aucune facture payée sur les six derniers mois.</p></div>;
  }

  const width = 600;
  const height = 180;
  const pad = 18;
  const max = data.months.reduce((result, month) => month.cents > result ? month.cents : result, 0n) || 1n;
  const points = data.months.map((month, index) => ({ ...month, x: pad + ((width - pad * 2) * index) / (data.months.length - 1), y: height - pad - Number((month.cents * BigInt(height - pad * 2)) / max) }));
  const path = points.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");

  return <div>
    <div role="img" aria-label={`Chiffre facturé payé par mois sur six mois, total ${money(data.months.reduce((sum, month) => sum + month.cents, 0n))}`} className="min-w-0 overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[200px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((line) => <line key={line} x1={pad} x2={width - pad} y1={pad + line * ((height - pad * 2) / 3)} y2={pad + line * ((height - pad * 2) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        <path d={path} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {points.map((point) => <circle key={`${point.year}-${point.month}`} cx={point.x} cy={point.y} r="3.5" fill="#7c3aed"><title>{`${label(point)} · ${money(point.cents)}`}</title></circle>)}
      </svg>
      <ol className="grid grid-cols-6 gap-1 text-center text-[10px] text-slate-400" aria-hidden="true">{points.map((point) => <li key={`${point.year}-${point.month}`}>{label(point)}</li>)}</ol>
    </div>
    <table className="sr-only"><caption>Factures payées regroupées par date d’émission sur six mois</caption><thead><tr><th scope="col">Mois</th><th scope="col">Montant</th><th scope="col">Factures</th></tr></thead><tbody>{points.map((point) => <tr key={`${point.year}-${point.month}`}><th scope="row">{label(point)} {point.year}</th><td>{money(point.cents)}</td><td>{point.count}</td></tr>)}</tbody></table>
  </div>;
}
