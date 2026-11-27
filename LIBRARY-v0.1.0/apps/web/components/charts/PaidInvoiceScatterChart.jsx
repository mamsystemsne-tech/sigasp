import { summarizeMonthlyInvoiceScatter } from "@/lib/charts/invoice-scatter";

const usd = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

export function PaidInvoiceScatterChart({ summary, sales, variant = "datetime" }) {
  if (!summary) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Source de factures indisponible.</div>;
  if (!summary.points.length) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture payée cette année.</div>;
  const width = 600;
  const height = 220;
  const left = 36;
  const right = width - 18;
  const top = 18;
  const bottom = height - 28;
  if (variant === "volume-revenue" && sales?.monthlyCents) {
    const months = summarizeMonthlyInvoiceScatter(sales);
    const maxCount = Math.max(1, ...months.map(({ count }) => count));
    const maxRevenue = months.reduce((max, { cents }) => cents > max ? cents : max, 1n);
    const monthlyPoints = months.map(({ month, count, cents }) => ({
      month,
      count,
      cents,
      x: left + (count / maxCount) * (right - left),
      y: bottom - (Number(cents * BigInt(bottom - top) / maxRevenue)),
    }));
    return <div>
      <div role="img" aria-label={`Factures payées par mois en ${summary.year}, nombre de factures en fonction du montant payé`} className="overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full" preserveAspectRatio="none" aria-hidden="true">
          <text x={left} y={top - 5} className="fill-slate-500 text-[10px]">Montant payé (USD)</text>
          {[0, 1, 2, 3].map((line) => <line key={line} x1={left} x2={right} y1={top + line * ((bottom - top) / 3)} y2={top + line * ((bottom - top) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
          <line x1={left} x2={right} y1={bottom} y2={bottom} stroke="#94a3b8" />
          <text x={left} y={height - 5} className="fill-slate-500 text-[10px]">0 factures</text><text x={right} y={height - 5} textAnchor="end" className="fill-slate-500 text-[10px]">{maxCount} factures</text>
          {monthlyPoints.map(({ month, count, cents, x, y }) => <circle key={month} cx={x} cy={y} r="4" fill="#7c3aed" fillOpacity=".7"><title>{`${new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(summary.year, month, 1)))} · ${count} facture(s) · ${usd.format(Number(cents) / 100)}`}</title></circle>)}
        </svg>
      </div>
      <table className="sr-only"><caption>Nombre de factures payées et montants correspondants par mois en {summary.year}</caption><thead><tr><th scope="col">Mois</th><th scope="col">Factures payées</th><th scope="col">Montant payé</th></tr></thead><tbody>{monthlyPoints.map(({ month, count, cents }) => <tr key={month}><th scope="row">{new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(summary.year, month, 1)))}</th><td>{count}</td><td>{usd.format(Number(cents) / 100)}</td></tr>)}</tbody></table>
    </div>;
  }
  const yearStart = Date.UTC(summary.year, 0, 1);
  const yearEnd = Date.UTC(summary.year + 1, 0, 1);
  const maxCents = summary.points.reduce((max, point) => point.cents > max ? point.cents : max, 1n);
  const points = summary.points.map((point) => ({
    ...point,
    x: left + ((point.time - yearStart) / (yearEnd - yearStart)) * (right - left),
    y: bottom - Number((point.cents * BigInt(bottom - top)) / maxCents),
  }));
  return <div>
    <div role="img" aria-label={`Factures payées émises en ${summary.year}, axe horizontal date d’émission, axe vertical montant`} className="overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((line) => <line key={line} x1={left} x2={right} y1={top + line * ((bottom - top) / 3)} y2={top + line * ((bottom - top) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        <line x1={left} x2={right} y1={bottom} y2={bottom} stroke="#94a3b8" />
        {points.map((point) => <circle key={point.id} cx={point.x} cy={point.y} r="4" fill="#7c3aed" fillOpacity=".65"><title>{`${point.date} · ${usd.format(Number(point.cents) / 100)}`}</title></circle>)}
        <text x={left} y={height - 5} className="fill-slate-500 text-[10px]">Jan</text><text x={right} y={height - 5} textAnchor="end" className="fill-slate-500 text-[10px]">Déc.</text>
      </svg>
    </div>
    <table className="sr-only"><caption>Factures payées selon leur date d’émission et leur montant en {summary.year}</caption><thead><tr><th scope="col">Date</th><th scope="col">Montant</th></tr></thead><tbody>{points.map((point) => <tr key={point.id}><th scope="row">{point.date}</th><td>{usd.format(Number(point.cents) / 100)}</td></tr>)}</tbody></table>
  </div>;
}
