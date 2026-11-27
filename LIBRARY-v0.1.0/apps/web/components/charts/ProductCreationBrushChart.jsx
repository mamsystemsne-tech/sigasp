"use client";

import { useMemo, useState } from "react";
import { selectProductTrendRange } from "@/lib/products/creation-trend";

const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" });
const monthShortFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const monthName = (year, month) => monthFormatter.format(new Date(Date.UTC(year, month, 1)));

function pointsFor(months, width, height, pad, maxCount) {
  const max = Math.max(1, maxCount);
  return months.map(({ month, count }, index) => ({
    month,
    count,
    x: pad + ((width - pad * 2) * index) / Math.max(1, months.length - 1),
    y: height - pad - (count * (height - pad * 2)) / max,
  }));
}

function linePath(points) {
  return points.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ");
}

export function ProductCreationBrushChart({ trend }) {
  const [fromMonth, setFromMonth] = useState(0);
  const [toMonth, setToMonth] = useState(11);
  const selectedMonths = useMemo(() => selectProductTrendRange(trend?.monthlyCounts, fromMonth, toMonth), [trend?.monthlyCounts, fromMonth, toMonth]);

  if (!trend?.total) {
    return <div role="status" className="flex min-h-56 items-center justify-center rounded-sm bg-slate-50 px-4 text-center text-sm text-slate-500">Aucun produit créé cette année.</div>;
  }

  const width = 600;
  const overviewHeight = 90;
  const chartHeight = 180;
  const pad = 18;
  const maxCount = Math.max(...trend.monthlyCounts, 1);
  const overviewPoints = pointsFor(trend.monthlyCounts.map((count, month) => ({ month, count })), width, overviewHeight, 8, maxCount);
  const visiblePoints = pointsFor(selectedMonths, width, chartHeight, pad, maxCount);
  const overviewPath = linePath(overviewPoints);
  const selectedPath = linePath(visiblePoints);
  const slotWidth = (width - pad * 2) / 12;
  const selectionX = pad + fromMonth * slotWidth;
  const selectionWidth = (toMonth - fromMonth + 1) * slotWidth;

  return <div className="space-y-4">
    <div className="grid gap-4 rounded-sm bg-slate-50 p-3 sm:grid-cols-2 sm:p-4">
      <label className="block text-xs font-medium text-slate-600">Premier mois
        <input type="range" min="0" max="11" step="1" value={fromMonth} aria-label="Premier mois de la période" aria-valuetext={monthName(trend.year, fromMonth)} onChange={(event) => setFromMonth(Math.min(Number(event.target.value), toMonth))} className="mt-2 block w-full accent-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" />
        <span className="text-[11px] text-slate-500">{monthName(trend.year, fromMonth)}</span>
      </label>
      <label className="block text-xs font-medium text-slate-600">Dernier mois
        <input type="range" min="0" max="11" step="1" value={toMonth} aria-label="Dernier mois de la période" aria-valuetext={monthName(trend.year, toMonth)} onChange={(event) => setToMonth(Math.max(Number(event.target.value), fromMonth))} className="mt-2 block w-full accent-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" />
        <span className="text-[11px] text-slate-500">{monthName(trend.year, toMonth)}</span>
      </label>
    </div>
    <div aria-hidden="true" className="min-w-0 overflow-hidden rounded-sm border border-slate-100 bg-white p-2">
      <svg viewBox={`0 0 ${width} ${overviewHeight}`} className="h-20 w-full" preserveAspectRatio="none">
        <path d={overviewPath} fill="none" stroke="#a78bfa" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <rect x={selectionX} y="3" width={selectionWidth} height={overviewHeight - 6} fill="#7c3aed" fillOpacity=".12" stroke="#6d28d9" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
    <div role="img" aria-label={`Créations produit de ${monthName(trend.year, fromMonth)} à ${monthName(trend.year, toMonth)} ${trend.year}`} className="min-w-0 overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${chartHeight}`} className="h-[190px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((line) => <line key={line} x1={pad} x2={width - pad} y1={pad + line * ((chartHeight - pad * 2) / 3)} y2={pad + line * ((chartHeight - pad * 2) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {selectedPath && <path d={selectedPath} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
        {visiblePoints.map(({ month, count, x, y }) => <circle key={month} cx={x} cy={y} r="3.5" fill="#7c3aed"><title>{`${monthName(trend.year, month)} · ${count} produit(s)`}</title></circle>)}
      </svg>
      <ol className="grid gap-1 text-center text-[10px] text-slate-400" style={{ gridTemplateColumns: `repeat(${selectedMonths.length}, minmax(0, 1fr))` }} aria-hidden="true">
        {selectedMonths.map(({ month }) => <li key={month}>{monthShortFormatter.format(new Date(Date.UTC(trend.year, month, 1))).replace(".", "")}</li>)}
      </ol>
    </div>
    <p aria-live="polite" className="text-xs text-slate-500">{selectedMonths.length} mois affichés : {monthName(trend.year, fromMonth)} à {monthName(trend.year, toMonth)} {trend.year}.</p>
    <table className="sr-only"><caption>Produits créés pendant la période sélectionnée en {trend.year}</caption><thead><tr><th scope="col">Mois</th><th scope="col">Produits créés</th></tr></thead><tbody>{selectedMonths.map(({ month, count }) => <tr key={month}><th scope="row">{monthName(trend.year, month)}</th><td>{count}</td></tr>)}</tbody></table>
  </div>;
}
