"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const listItems = ["Élément de liste A", "Élément de liste B", "Élément de liste C", "Élément de liste D"];
const tones = ["Primaire", "Secondaire", "Succès", "Alerte", "Information"];

function Panel({ title, children }) {
  return <section className="min-w-0 rounded-md border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-sm font-semibold text-slate-700">{title}</h2>{children}</section>;
}

export function ListsShowcase() {
  const [selectedItem, setSelectedItem] = useState(0);
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Collections</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Listes</h1></header>
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <Panel title="Liste simple"><ul className="divide-y divide-slate-200 rounded border border-slate-200">{listItems.map((item) => <li key={item} className="px-4 py-3 text-sm text-slate-600">{item}</li>)}</ul></Panel>
      <Panel title="Éléments sélectionnables"><div className="overflow-hidden rounded border border-slate-200">{listItems.map((item, i) => <button key={item} type="button" aria-pressed={selectedItem === i} onClick={() => setSelectedItem(i)} className={`block min-h-11 w-full border-b border-slate-100 px-4 py-2 text-left text-sm last:border-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-violet-600 ${selectedItem === i ? "bg-violet-50 font-semibold text-violet-800" : "text-slate-600 hover:bg-slate-50"}`}>{item}</button>)}<button type="button" disabled className="min-h-11 w-full cursor-not-allowed bg-slate-50 px-4 py-2 text-left text-sm text-slate-400">Élément désactivé</button></div></Panel>
      <Panel title="Variantes contextuelles"><ul className="space-y-2">{tones.map((tone, i) => <li key={tone} className={`rounded border px-4 py-2.5 text-sm ${["border-violet-200 bg-violet-50 text-violet-900", "border-slate-200 bg-slate-50 text-slate-800", "border-emerald-200 bg-emerald-50 text-emerald-900", "border-amber-200 bg-amber-50 text-amber-950", "border-sky-200 bg-sky-50 text-sky-900"][i]}`}>{tone} · élément d’exemple</li>)}</ul></Panel>
      <Panel title="Liste avec indicateurs"><ul className="divide-y divide-slate-100">{listItems.slice(0, 3).map((item, i) => <li key={item} className="flex items-center justify-between gap-3 py-3 text-sm text-slate-600"><span>{item}</span><span className="rounded-full bg-slate-100 px-2 py-1 text-xs">{i + 1}</span></li>)}</ul></Panel>
    </div>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : lists.html · éléments génériques sans données métier</p>
  </main>;
}

const paginationVariants = [
  { title: "Pagination par défaut" }, { title: "Pagination avec icônes", icons: true },
  { title: "État actif", active: 2 }, { title: "États désactivés", active: 1, disabledEdges: true },
  { title: "Alignement centré", align: "center" }, { title: "Alignement à droite", align: "right" },
  { title: "Alignement à gauche", align: "left" }, { title: "Grande pagination", size: "large" },
  { title: "Petite pagination", size: "small" },
];

function PaginationExample({ variant, index }) {
  const [page, setPage] = useState(variant.active ?? 1);
  const isDisabled = variant.disabledEdges;
  const size = variant.size === "large" ? "px-5 py-3 text-base" : variant.size === "small" ? "px-2 py-1 text-xs" : "px-3 py-2 text-sm";
  const control = (label, next, disabled = false, icon = null) => <button type="button" disabled={disabled} onClick={() => setPage(next)} aria-label={icon ? label : undefined} className={`min-h-9 border border-slate-200 bg-white ${size} text-slate-600 hover:bg-slate-50 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-300`}>{icon ?? label}</button>;
  return <Panel title={variant.title}><nav aria-label={`${variant.title}, exemple ${index + 1}`} className={`flex flex-wrap items-center gap-1 ${variant.align === "center" ? "justify-center" : variant.align === "right" ? "justify-end" : "justify-start"}`}>
    {control("Page précédente", Math.max(1, page - 1), isDisabled && page === 1, variant.icons ? <ChevronLeft size={16} aria-hidden="true" /> : null)}
    {[1, 2, 3].map((number) => <button key={number} type="button" onClick={() => setPage(number)} aria-current={page === number ? "page" : undefined} className={`min-h-9 border px-3 ${size} focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${page === number ? "border-violet-700 bg-violet-700 font-semibold text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{number}</button>)}
    {control("Page suivante", Math.min(3, page + 1), isDisabled && page === 3, variant.icons ? <ChevronRight size={16} aria-hidden="true" /> : null)}
  </nav><p aria-live="polite" className="mt-3 text-xs text-slate-500">Page {page} sélectionnée</p></Panel>;
}

export function PaginationShowcase() {
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Navigation</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Pagination</h1></header>
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">{paginationVariants.map((variant, index) => <PaginationExample key={variant.title} variant={variant} index={index} />)}</div>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : pagination.html · pagination locale de démonstration</p>
  </main>;
}
