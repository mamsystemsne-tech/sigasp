"use client";

import { useState } from "react";
import { getInvoiceSalesZoomMonths } from "@/lib/charts/invoice-sales-zoom-data";

const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const usd = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

export function InvoiceSalesZoomChart({ sales, sixMonthSales }) {
  const [windowSize, setWindowSize] = useState(12);
  const months = getInvoiceSalesZoomMonths({ annualSales: sales, sixMonthSales }, windowSize);
  if (!months.some(({ count }) => count > 0)) return <div className="flex min-h-[250px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500" role="status">Aucune facture payée sur cette période.</div>;
  const max = months.reduce((largest, month) => month.cents > largest ? month.cents : largest, 1n);
  const width = 600;
  const height = 250;
  const left = 34;
  const right = width - 20;
  const top = 18;
  const bottom = height - 34;
  const points = months.map((month, index) => ({
    ...month,
    year: month.year ?? sales.year,
    x: left + (months.length === 1 ? 0 : index * (right - left) / (months.length - 1)),
    y: bottom - Number((month.cents * 10000n) / max) / 10000 * (bottom - top),
  }));
  return <div>
    <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Période affichée">
      {[6, 12].map((size) => <button key={size} type="button" aria-pressed={windowSize === size} onClick={() => setWindowSize(size)} className="rounded-sm border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">{size === 12 ? "Année en cours" : "6 derniers mois"}</button>)}
      <span className="text-xs text-slate-500" aria-live="polite">{windowSize === 12 ? "Année en cours" : "6 derniers mois"} affichés</span>
    </div>
    <div role="img" aria-label={windowSize === 6 ? "Montants payés par mois sur les six derniers mois" : `Montants payés par mois pendant l'année ${sales.year}`} className="overflow-hidden rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-[230px] w-full" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => <line key={index} x1={left} x2={right} y1={top + index * ((bottom - top) / 3)} y2={top + index * ((bottom - top) / 3)} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {points.map((point) => <rect key={`${point.year}-${point.month}`} x={point.x - 10} y={point.y} width="20" height={bottom - point.y} rx="2" fill="#7c3aed"><title>{`${monthFormatter.format(new Date(Date.UTC(point.year, point.month, 1)))} ${point.year}: ${usd.format(Number(point.cents) / 100)}`}</title></rect>)}
        {points.map((point) => <text key={`label-${point.year}-${point.month}`} x={point.x} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[9px]">{monthFormatter.format(new Date(Date.UTC(point.year, point.month, 1))).replace(".", "")}</text>)}
      </svg>
    </div>
    <table className="sr-only"><caption>Montants payés sur la période affichée</caption><thead><tr><th scope="col">Mois</th><th scope="col">Montant USD</th><th scope="col">Nombre de factures</th></tr></thead><tbody>{points.map((point) => <tr key={`row-${point.year}-${point.month}`}><th scope="row">{monthFormatter.format(new Date(Date.UTC(point.year, point.month, 1)))} {point.year}</th><td>{usd.format(Number(point.cents) / 100)}</td><td>{point.count}</td></tr>)}</tbody></table>
  </div>;
}
