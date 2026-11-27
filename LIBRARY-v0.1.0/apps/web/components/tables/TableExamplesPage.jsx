"use client";

import { useState } from "react";
import { LayoutGrid, List, Maximize2, Minimize2, Search, TableProperties } from "lucide-react";

const variants = {
  filter: {
    title: "Filter",
    subtitle: "Filtrage des lignes",
    columns: ["Thumbnail", "Title", "Category", "Description"],
    controls: "filter",
  },
  full: {
    title: "Fullscreen",
    subtitle: "Mode plein écran",
    columns: ["Thumbnail", "Title", "Category", "Description"],
    controls: "fullscreen",
  },
  list: {
    title: "List",
    subtitle: "Liste de produits",
    columns: [],
    controls: "list",
  },
  paging: {
    title: "Paging",
    subtitle: "Navigation entre les pages",
    columns: ["Thumbnail", "Title", "Category", "Description"],
    controls: "paging",
  },
};

export function TableExamplesPage({ variant }) {
  const [fullscreen, setFullscreen] = useState(false);
  const [listView, setListView] = useState("list");
  const config = variants[variant];

  return (
    <main className="min-w-0 space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Tables / Exemples</p>
          <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">{config.title}</h1>
        </div>
        {variant === "full" && !fullscreen ? (
          <button
            type="button"
            aria-pressed={fullscreen}
            onClick={() => setFullscreen((current) => !current)}
            className="inline-flex min-h-10 w-fit items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"
          >
            {fullscreen ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
            {fullscreen ? "Quitter le plein écran" : "Activer le plein écran"}
          </button>
        ) : null}
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Les lignes d’exemple Gull ne sont pas des données réelles. Les fonctions de filtrage, d’export et de pagination restent désactivées jusqu’à la connexion d’une source métier.
      </aside>

      <section className={`${fullscreen ? "fixed inset-2 z-40 overflow-auto bg-white p-5 shadow-2xl sm:inset-6 sm:p-8" : ""} min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]`}>
        {variant === "full" && fullscreen ? (
          <div className="mb-4 flex justify-end">
            <button
              type="button"
              aria-pressed="true"
              onClick={() => setFullscreen(false)}
              className="inline-flex min-h-10 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"
            >
              <Minimize2 size={16} aria-hidden="true" />
              Quitter le plein écran
            </button>
          </div>
        ) : null}
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <TableProperties size={17} aria-hidden="true" />
            {config.subtitle}
          </div>
          {config.controls === "list" ? (
            <div className="flex flex-wrap gap-2">
              <div aria-label="Mode d’affichage" className="inline-flex rounded-md border border-slate-200 p-0.5" role="group">
                <button
                  type="button"
                  aria-label="Vue en grille"
                  aria-pressed={listView === "grid"}
                  onClick={() => setListView("grid")}
                  className={`inline-flex min-h-9 items-center gap-2 rounded px-2.5 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${listView === "grid" ? "bg-violet-100 text-violet-800" : "text-slate-500 hover:bg-slate-50"}`}
                >
                  <LayoutGrid aria-hidden="true" size={16} />
                  <span className="sr-only sm:not-sr-only">Grille</span>
                </button>
                <button
                  type="button"
                  aria-label="Vue en liste"
                  aria-pressed={listView === "list"}
                  onClick={() => setListView("list")}
                  className={`inline-flex min-h-9 items-center gap-2 rounded px-2.5 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${listView === "list" ? "bg-violet-100 text-violet-800" : "text-slate-500 hover:bg-slate-50"}`}
                >
                  <List aria-hidden="true" size={16} />
                  <span className="sr-only sm:not-sr-only">Liste</span>
                </button>
              </div>
              <label className="inline-flex min-h-10 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm text-slate-400">
                <input aria-label="Tout sélectionner" disabled type="checkbox" className="size-4 accent-violet-700" />
                Sélection indisponible
              </label>
            </div>
          ) : config.controls === "filter" ? (
            <div className="flex flex-wrap gap-2">
              <label className="flex min-h-10 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">
                <Search size={15} aria-hidden="true" />
                <span className="sr-only">Recherche indisponible</span>
                <input
                  aria-label="Recherche indisponible"
                  disabled
                  placeholder={config.controls === "filter" ? "Search Products — source non connectée" : "Source non connectée"}
                  className="w-44 bg-transparent outline-none placeholder:text-slate-400 disabled:cursor-not-allowed"
                />
              </label>
              <button type="button" disabled className="min-h-10 rounded-md border border-slate-200 px-3 text-sm text-slate-400 disabled:cursor-not-allowed">Effacer</button>
            </div>
          ) : null}
        </div>

        {config.controls === "list" ? (
          <div className={`grid min-h-64 gap-4 p-5 ${listView === "grid" ? "sm:grid-cols-2 xl:grid-cols-4" : "grid-cols-1"}`}>
            <div className={`flex min-h-56 items-center justify-center rounded-md border border-dashed border-slate-200 bg-slate-50 p-6 text-center ${listView === "list" ? "sm:flex-row sm:gap-4" : "col-span-full flex-col"}`}>
              <LayoutGrid aria-hidden="true" className="text-slate-300" size={26} />
              <div>
                <p className="mt-3 text-sm font-medium text-slate-600">Aucun produit à afficher</p>
                <p className="mt-1 text-xs leading-5 text-slate-400">Connectez une source métier pour afficher et sélectionner des éléments.</p>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="overflow-auto"
            style={variant === "full" || variant === "paging" ? { height: fullscreen ? "calc(100vh - 190px)" : "min(520px, calc(100vh - 270px))" } : undefined}
          >
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  {config.columns.map((column) => <th key={column} scope="col" className="px-4 py-3 font-semibold">{column}</th>)}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td colSpan={config.columns.length} className="px-4 py-14 text-center">
                    <TableProperties size={25} className="mx-auto text-slate-300" aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium text-slate-600">Aucune donnée à afficher</p>
                    <p className="mt-1 text-xs text-slate-400">Connectez une source métier pour activer cette table.</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {config.controls === "paging" || config.controls === "list" ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
            <span className="text-sm text-slate-500">{config.controls === "list" ? "Pagination (8 produits par page) indisponible sans données." : "Pagination (10 lignes par page) indisponible sans données."}</span>
            <div className="flex gap-2">
              <button type="button" disabled className="min-h-10 rounded-md border border-slate-200 px-3 text-sm text-slate-400 disabled:cursor-not-allowed">Précédent</button>
              <button type="button" disabled className="min-h-10 rounded-md border border-slate-200 px-3 text-sm text-slate-400 disabled:cursor-not-allowed">Suivant</button>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  );
}
