const amountFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });
const compactAmountFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const dateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", timeZone: "UTC" });

function dollars(cents) {
  return Number(cents) / 100;
}

export function InvoiceCandlestickChart({ summary }) {
  const candles = summary?.candles ?? [];
  if (!candles.length) {
    return <div className="flex min-h-[220px] flex-col items-center justify-center rounded-sm bg-slate-50 px-4 py-8 text-center sm:min-h-[300px]" role="status">
      <p className="text-sm font-medium text-slate-600">Aucune facture créée sur les 30 derniers jours.</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">Les montants des factures du compte connecté seront regroupés par jour.</p>
    </div>;
  }

  const width = 840;
  const height = 252;
  const left = 76;
  const right = 12;
  const top = 12;
  const bottom = 30;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const low = candles.reduce((value, item) => item.lowCents < value ? item.lowCents : value, candles[0].lowCents);
  const high = candles.reduce((value, item) => item.highCents > value ? item.highCents : value, candles[0].highCents);
  const spread = Number(high - low);
  const padding = spread === 0 ? Math.max(Number(high < 0n ? -high : high) * 0.05, 100) : spread * 0.08;
  const minValue = Number(low) - padding;
  const maxValue = Number(high) + padding;
  const valueRange = maxValue - minValue || 1;
  const yFor = (value) => top + ((maxValue - Number(value)) / valueRange) * plotHeight;
  const step = plotWidth / candles.length;
  const bodyWidth = Math.max(2, Math.min(10, step * 0.58));
  const ticks = Array.from({ length: 4 }, (_, index) => minValue + ((maxValue - minValue) * index) / 3);

  return <div>
    <p className="mb-3 text-xs leading-5 text-slate-500">Montants des factures créées par jour, compte connecté · ouverture, plus haut, plus bas et clôture (USD).</p>
    <figure aria-labelledby="invoice-candlestick-caption" className="min-w-0 rounded-sm bg-slate-50 p-2 sm:p-3">
      <figcaption className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600" id="invoice-candlestick-caption">
        <span><span aria-hidden="true" className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />Clôture supérieure ou égale à l’ouverture</span>
        <span><span aria-hidden="true" className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />Clôture inférieure à l’ouverture</span>
      </figcaption>
      <svg aria-hidden="true" className="h-56 w-full md:h-[350px]" preserveAspectRatio="none" viewBox={`0 0 ${width} ${height}`}>
        {ticks.map((value, index) => {
          const y = yFor(BigInt(Math.round(value)));
          return <g key={index}>
            <line x1={left} x2={width - right} y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="3 4" />
          </g>;
        })}
        {candles.map((candle, index) => {
          const x = left + step * (index + 0.5);
          const openY = yFor(candle.openCents);
          const closeY = yFor(candle.closeCents);
          const rising = candle.closeCents >= candle.openCents;
          const color = rising ? "#10b981" : "#f43f5e";
          const bodyY = Math.min(openY, closeY);
          const bodyHeight = Math.max(1, Math.abs(openY - closeY));
          const label = `${candle.date} · ${candle.count} facture${candle.count > 1 ? "s" : ""} · ouverture ${amountFormatter.format(dollars(candle.openCents))} · plus haut ${amountFormatter.format(dollars(candle.highCents))} · plus bas ${amountFormatter.format(dollars(candle.lowCents))} · clôture ${amountFormatter.format(dollars(candle.closeCents))}`;
          return <g key={candle.date}>
            <title>{label}</title>
            <line x1={x} x2={x} y1={yFor(candle.highCents)} y2={yFor(candle.lowCents)} stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            <rect x={x - bodyWidth / 2} y={bodyY} width={bodyWidth} height={bodyHeight} fill={color} rx="1" />
          </g>;
        })}
      </svg>
      <div className="mt-1 flex justify-between gap-3 text-[11px] text-slate-500">
        <span>{dateFormatter.format(new Date(`${candles[0].date}T00:00:00Z`))}</span>
        <span>{dateFormatter.format(new Date(`${candles.at(-1).date}T00:00:00Z`))}</span>
      </div>
      <p className="mt-1 text-end text-[11px] text-slate-500">Échelle des montants : {compactAmountFormatter.format(dollars(low))} – {compactAmountFormatter.format(dollars(high))}</p>
    </figure>
    <div className="sr-only">
      <table>
        <caption>Montants des factures créées par jour sur les 30 derniers jours, en USD</caption>
        <thead><tr><th scope="col">Date</th><th scope="col">Nombre de factures</th><th scope="col">Ouverture</th><th scope="col">Plus haut</th><th scope="col">Plus bas</th><th scope="col">Clôture</th></tr></thead>
        <tbody>{candles.map((candle) => <tr key={candle.date}>
          <th scope="row">{candle.date}</th><td>{candle.count}</td><td>{amountFormatter.format(dollars(candle.openCents))}</td><td>{amountFormatter.format(dollars(candle.highCents))}</td><td>{amountFormatter.format(dollars(candle.lowCents))}</td><td>{amountFormatter.format(dollars(candle.closeCents))}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </div>;
}
