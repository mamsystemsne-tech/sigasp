const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const usdFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });
const formatUsd = (cents) => usdFormatter.format(Number(cents) / 100);

export function InvoiceSalesLineChart({ sales, variant = "line" }) {
  if (!sales?.yearCount) return <div className="flex min-h-[250px] flex-col items-center justify-center rounded-sm bg-slate-50 px-4 text-center sm:min-h-[300px]"><p className="text-sm font-medium text-slate-600">No invoices issued this year are marked paid.</p></div>;

  const width = 600;
  const height = 180;
  const pad = 18;
  const maxCents = sales.monthlyCents.reduce((max, month) => month.cents > max ? month.cents : max, 0n) || 1n;
  const points = sales.monthlyCents.map(({ month, cents }) => ({
    month,
    cents,
    x: pad + ((width - pad * 2) * month) / 11,
    y: height - pad - Number((cents * BigInt(height - pad * 2)) / maxCents),
  }));
  const path = points.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
  const smoothPath = points.slice(1).reduce((result, point, index) => {
    const previous = points[index];
    const middleX = (previous.x + point.x) / 2;
    return `${result} C ${middleX} ${previous.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`;
  }, `M ${points[0].x} ${points[0].y}`);
  const linePath = variant === "area-spline" ? smoothPath : path;
  const baseline = height - pad;
  const areaPath = `${linePath} L ${points.at(-1).x} ${baseline} L ${points[0].x} ${baseline} Z`;

  return <div>
    <div role="img" aria-label={`Monthly issued and currently paid invoices for ${sales.year}, total ${formatUsd(sales.yearCents)}`} className="min-w-0 overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[200px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((line) => <line key={line} x1={pad} x2={width - pad} y1={pad + line * ((height - pad * 2) / 3)} y2={pad + line * ((height - pad * 2) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {(variant === "area" || variant === "area-full" || variant === "area-spline" || variant === "area-timeline") && <>
          {variant === "area-timeline" && <defs><linearGradient id="invoice-sales-timeline-gradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7c3aed" stopOpacity=".45" /><stop offset="100%" stopColor="#7c3aed" stopOpacity=".06" /></linearGradient></defs>}
          <path d={areaPath} fill={variant === "area-timeline" ? "url(#invoice-sales-timeline-gradient)" : "#7c3aed"} fillOpacity={variant === "area-full" ? ".3" : variant === "area-timeline" ? "1" : ".14"} stroke="none" />
        </>}
        {variant === "column" ? points.map(({ month, cents, x, y }) => <rect key={month} x={x - 12} y={y} width="24" height={baseline - y} rx="2" fill="#7c3aed"><title>{`${monthFormatter.format(new Date(Date.UTC(sales.year, month, 1)))} · ${formatUsd(cents)}`}</title></rect>) : <>
          <path d={linePath} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {points.map(({ month, cents, x, y }) => <circle key={month} cx={x} cy={y} r="3.5" fill="#7c3aed"><title>{`${monthFormatter.format(new Date(Date.UTC(sales.year, month, 1)))} · ${formatUsd(cents)}`}</title></circle>)}
        </>}
      </svg>
      <ol className="grid grid-cols-12 gap-1 text-center text-[10px] text-slate-400" aria-hidden="true">
        {points.map(({ month }) => <li key={month}>{monthFormatter.format(new Date(Date.UTC(sales.year, month, 1))).replace(".", "")}</li>)}
      </ol>
    </div>
    <table className="sr-only">
      <caption>Monthly billed revenue for {sales.year}, grouped by issue date and paid status</caption>
      <thead><tr><th scope="col">Month</th><th scope="col">Amount</th><th scope="col">Invoice count</th></tr></thead>
      <tbody>{sales.monthlyCents.map(({ month, cents, count }) => <tr key={month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(sales.year, month, 1)))}</th><td>{formatUsd(cents)}</td><td>{count}</td></tr>)}</tbody>
    </table>
  </div>;
}
