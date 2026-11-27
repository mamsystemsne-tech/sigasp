const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });

export function ProductCreationTrendChart({ trend }) {
  if (!trend?.total) {
    return <div role="status" className="flex min-h-[250px] flex-col items-center justify-center rounded-sm bg-slate-50 px-4 text-center sm:min-h-[300px]">
      <p className="text-sm font-medium text-slate-600">Aucun produit créé cette année.</p>
    </div>;
  }

  const width = 600;
  const height = 180;
  const pad = 18;
  const maxCount = Math.max(...trend.monthlyCounts, 1);
  const points = trend.monthlyCounts.map((count, month) => ({
    month,
    count,
    x: pad + ((width - pad * 2) * month) / 11,
    y: height - pad - (count * (height - pad * 2)) / maxCount,
  }));
  const path = points.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");

  return <div>
    <div role="img" aria-label={`${trend.total} produits créés en ${trend.year}, répartis par mois`} className="min-w-0 overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[200px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((line) => <line key={line} x1={pad} x2={width - pad} y1={pad + line * ((height - pad * 2) / 3)} y2={pad + line * ((height - pad * 2) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        <path d={path} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {points.map(({ month, count, x, y }) => <circle key={month} cx={x} cy={y} r="3.5" fill="#7c3aed"><title>{`${monthFormatter.format(new Date(Date.UTC(trend.year, month, 1)))} · ${count}`}</title></circle>)}
      </svg>
      <ol className="grid grid-cols-12 gap-1 text-center text-[10px] text-slate-400" aria-hidden="true">
        {points.map(({ month }) => <li key={month}>{monthFormatter.format(new Date(Date.UTC(trend.year, month, 1))).replace(".", "")}</li>)}
      </ol>
    </div>
    <table className="sr-only">
      <caption>Nombre de produits créés par mois en {trend.year}</caption>
      <thead><tr><th scope="col">Mois</th><th scope="col">Produits créés</th></tr></thead>
      <tbody>{points.map(({ month, count }) => <tr key={month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(trend.year, month, 1)))} {trend.year}</th><td>{count}</td></tr>)}</tbody>
    </table>
  </div>;
}
