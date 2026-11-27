const usd = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

export function PaidInvoiceBubbleChart({ summary, variant = "simple" }) {
  if (!summary) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Source de factures indisponible.</div>;
  if (!summary.points.length) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture pay&eacute;e cette ann&eacute;e.</div>;
  const width = 600;
  const height = 220;
  const left = 36;
  const right = width - 18;
  const top = 18;
  const bottom = height - 28;
  const yearStart = Date.UTC(summary.year, 0, 1);
  const yearEnd = Date.UTC(summary.year + 1, 0, 1);
  const maxCents = summary.points.reduce((max, point) => point.cents > max ? point.cents : max, 1n);
  const points = summary.points.map((point) => ({
    ...point,
    x: left + ((point.time - yearStart) / (yearEnd - yearStart)) * (right - left),
    y: bottom - Number((point.cents * BigInt(bottom - top)) / maxCents),
    radius: 3 + Math.min(8, Math.sqrt(point.count) * 2),
  }));
  const isGradient = variant === "gradient";
  return <div>
    <div role="img" aria-label={`Factures pay\u00e9es par date d'\u00e9mission en ${summary.year} : axe horizontal date, axe vertical montant, taille de bulle nombre de factures${isGradient ? ", bulles avec d\u00e9grad\u00e9" : ""}`} className="overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {isGradient ? <defs><radialGradient id="invoice-bubble-depth"><stop offset="0%" stopColor="#c4b5fd" /><stop offset="65%" stopColor="#8b5cf6" /><stop offset="100%" stopColor="#5b21b6" /></radialGradient></defs> : null}
        {[0, 1, 2, 3].map((line) => <line key={line} x1={left} x2={right} y1={top + line * ((bottom - top) / 3)} y2={top + line * ((bottom - top) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        <line x1={left} x2={right} y1={bottom} y2={bottom} stroke="#94a3b8" />
        {points.map((point) => <circle key={point.date} cx={point.x} cy={point.y} r={point.radius} fill={isGradient ? "url(#invoice-bubble-depth)" : "#7c3aed"} fillOpacity={isGradient ? "1" : ".55"} stroke={isGradient ? "#5b21b6" : "#6d28d9"}><title>{`${point.date} - ${usd.format(Number(point.cents) / 100)} - ${point.count} facture(s)`}</title></circle>)}
        <text x={left} y={height - 5} className="fill-slate-500 text-[10px]">Jan</text><text x={right} y={height - 5} textAnchor="end" className="fill-slate-500 text-[10px]">Dec.</text>
      </svg>
    </div>
    <table className="sr-only"><caption>Montants des factures pay&eacute;es regroup&eacute;s par date d'&eacute;mission en {summary.year}</caption><thead><tr><th scope="col">Date</th><th scope="col">Montant total</th><th scope="col">Nombre de factures</th></tr></thead><tbody>{points.map((point) => <tr key={point.date}><th scope="row">{point.date}</th><td>{usd.format(Number(point.cents) / 100)}</td><td>{point.count}</td></tr>)}</tbody></table>
  </div>;
}
