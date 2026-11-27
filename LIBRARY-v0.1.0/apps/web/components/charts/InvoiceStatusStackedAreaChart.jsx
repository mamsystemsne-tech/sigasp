"use client";

import { useState } from "react";
import { invoiceStatuses } from "@/lib/charts/invoice-statuses";

const labels = { paid: "Payées", pending: "En attente", draft: "Brouillons", void: "Annulées" };
const colors = { paid: "#059669", pending: "#f59e0b", draft: "#64748b", void: "#ef4444" };
const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" });

export function InvoiceStatusStackedAreaChart({ summary }) {
  const [selectedMonth, setSelectedMonth] = useState(0);
  if (!summary?.monthly?.length) return <p className="flex min-h-[220px] items-center justify-center rounded-sm bg-slate-50 text-sm text-slate-500">Aucune facture pour cette période.</p>;

  const width = 600;
  const baseline = 176;
  const chartHeight = 140;
  const padding = 24;
  const cumulative = Array(summary.monthly.length).fill(0);
  const maxTotal = Math.max(1, ...summary.monthly.map(({ statuses }) => invoiceStatuses.reduce((total, status) => total + statuses[status], 0)));
  const xFor = (index) => padding + ((width - padding * 2) * index) / Math.max(1, summary.monthly.length - 1);
  const yFor = (value) => baseline - (value / maxTotal) * chartHeight;
  const series = invoiceStatuses.map((status) => {
    const lower = [];
    const upper = [];
    summary.monthly.forEach(({ statuses }, index) => {
      lower.push(cumulative[index]);
      cumulative[index] += statuses[status];
      upper.push(cumulative[index]);
    });
    const points = [
      ...upper.map((value, index) => ({ x: xFor(index), y: yFor(value) })),
      ...lower.map((value, index) => ({ x: xFor(index), y: yFor(value) })).reverse(),
    ];
    const path = points.map(({ x, y }, index) => `${index ? "L" : "M"} ${x} ${y}`).join(" ") + " Z";
    return { status, path };
  });
  const pointerMonth = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    setSelectedMonth(Math.round(ratio * (summary.monthly.length - 1)));
  };
  const selected = summary.monthly[selectedMonth];
  const selectedLabel = `${monthFormatter.format(new Date(Date.UTC(summary.year, selected.month, 1)))} ${summary.year}`;

  return <div>
    <div className="rounded-sm bg-slate-50 p-3 sm:p-4">
      <svg viewBox={`0 0 ${width} 205`} className="h-[220px] w-full touch-pan-y" preserveAspectRatio="none" role="img" aria-label={`Factures mensuelles empilees par statut en ${summary.year}`} onPointerMove={pointerMonth}>
        {[0, 1, 2, 3].map((line) => <line key={line} x1={padding} x2={width - padding} y1={baseline - (line * chartHeight) / 3} y2={baseline - (line * chartHeight) / 3} stroke="#e2e8f0" strokeDasharray="3 4" />)}
        {series.map(({ status, path }) => <path key={status} d={path} fill={colors[status]} fillOpacity=".72"><title>{labels[status]}</title></path>)}
        <line x1={xFor(selectedMonth)} x2={xFor(selectedMonth)} y1="22" y2={baseline} stroke="#334155" strokeDasharray="3 3" pointerEvents="none" />
        {summary.monthly.map(({ month }, index) => <text key={month} x={xFor(index)} y="198" textAnchor="middle" fontSize="9" fill="#64748b">{monthFormatter.format(new Date(Date.UTC(summary.year, month, 1))).slice(0, 3)}</text>)}
      </svg>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-slate-600">{invoiceStatuses.map((status) => <span key={status} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm" style={{ backgroundColor: colors[status] }} aria-hidden="true" />{labels[status]}</span>)}</div>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
      <label className="font-medium text-slate-700" htmlFor="invoice-area-month">Mois inspecté</label>
      <select value={selectedMonth} id="invoice-area-month" className="rounded border border-slate-300 bg-white px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" onChange={(event) => setSelectedMonth(Number(event.target.value))}>
        {summary.monthly.map(({ month }, index) => <option key={month} value={index}>{monthFormatter.format(new Date(Date.UTC(summary.year, month, 1)))}</option>)}
      </select>
      <p aria-live="polite" className="text-xs text-slate-600">{selectedLabel} : {invoiceStatuses.map((status) => `${labels[status].toLowerCase()} ${selected.statuses[status]}`).join(", ")}.</p>
    </div>
    <table className="sr-only"><caption>Factures mensuelles empilées par statut en {summary.year}</caption>
      <thead><tr><th scope="col">Mois</th>{invoiceStatuses.map((status) => <th key={status} scope="col">{labels[status]}</th>)}</tr></thead>
      <tbody>{summary.monthly.map(({ month, statuses }) => <tr key={month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(summary.year, month, 1)))} {summary.year}</th>{invoiceStatuses.map((status) => <td key={status}>{statuses[status]}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}
