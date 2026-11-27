const quarters = ["T1", "T2", "T3", "T4"];
const usd = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

export function QuarterlyInvoiceSalesRadarChart({ summary }) {
  if (!summary) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Source de factures indisponible.</div>;
  const values = quarters.map((_, quarter) => summary.monthlyCents.slice(quarter * 3, quarter * 3 + 3).reduce((sum, month) => sum + month.cents, 0n));
  const max = values.reduce((largest, value) => value > largest ? value : largest, 0n);
  if (!max) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune vente facturée cette année.</div>;
  const center = 130;
  const radius = 82;
  const point = (axis, value) => {
    const angle = -Math.PI / 2 + axis * Math.PI / 2;
    const scale = Number((value * 10000n) / max) / 10000;
    return { x: center + Math.cos(angle) * radius * scale, y: center + Math.sin(angle) * radius * scale };
  };
  return <div className="flex min-w-0 flex-col gap-3">
    <div role="img" aria-label={`Montants des factures payées par trimestre en ${summary.year}`} className="min-w-0">
      <svg viewBox="0 0 260 260" className="mx-auto aspect-square w-full max-w-[340px]" aria-hidden="true">
        {[0.25, 0.5, 0.75, 1].map((scale) => <polygon key={scale} points={quarters.map((_, axis) => { const p = point(axis, (max * BigInt(scale * 100)) / 100n); return `${p.x},${p.y}`; }).join(" ")} fill="none" stroke="#cbd5e1" />)}
        {quarters.map((quarter, axis) => { const end = point(axis, max); const label = point(axis, max * 128n / 100n); return <g key={quarter}><line x1={center} y1={center} x2={end.x} y2={end.y} stroke="#cbd5e1" /><text x={label.x} y={label.y + 4} textAnchor="middle" className="fill-slate-600 text-[10px]">{quarter}</text></g>; })}
        <polygon points={values.map((value, axis) => { const p = point(axis, value); return `${p.x},${p.y}`; }).join(" ")} fill="#7c3aed" fillOpacity=".2" stroke="#7c3aed" strokeWidth="2" />
      </svg>
    </div>
    <table className="w-full text-left text-sm"><caption className="sr-only">Montants payes par trimestre en {summary.year}</caption><thead><tr><th scope="col" className="pb-2 text-xs text-slate-500">Trimestre</th><th scope="col" className="pb-2 text-right text-xs text-slate-500">Montant facture</th></tr></thead><tbody>{values.map((cents, index) => <tr key={quarters[index]} className="border-t border-slate-100"><th scope="row" className="py-2 font-medium text-slate-700">{quarters[index]}</th><td className="py-2 text-right tabular-nums text-slate-600">{usd.format(Number(cents) / 100)}</td></tr>)}</tbody></table>
  </div>;
}
