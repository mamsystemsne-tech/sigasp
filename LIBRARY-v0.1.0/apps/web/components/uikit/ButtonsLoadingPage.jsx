"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";

const buttonVariants = [
  { id: "primary", label: "Primaire", className: "bg-violet-700 text-white hover:bg-violet-800" },
  { id: "secondary", label: "Secondaire", className: "bg-slate-600 text-white hover:bg-slate-700" },
  { id: "success", label: "Succès", className: "bg-emerald-700 text-white hover:bg-emerald-800" },
  { id: "warning", label: "Avertissement", className: "bg-amber-400 text-slate-900 hover:bg-amber-500" },
  { id: "info", label: "Information", className: "bg-cyan-600 text-white hover:bg-cyan-700" },
  { id: "danger", label: "Danger", className: "bg-rose-700 text-white hover:bg-rose-800" },
  { id: "light", label: "Clair", className: "bg-slate-100 text-slate-800 hover:bg-slate-200" },
  { id: "dark", label: "Sombre", className: "bg-slate-950 text-white hover:bg-slate-800" },
];

const groups = [
  { id: "custom", title: "Boutons de chargement Gull", loadingLabel: "Chargement…", style: "custom" },
  { id: "ladda", title: "Boutons Ladda", loadingLabel: "Veuillez patienter", style: "ladda" },
];

export function ButtonsLoadingPage() {
  const [loadingIds, setLoadingIds] = useState(() => new Set());
  const timers = useRef(new Map());

  useEffect(() => () => {
    for (const timer of timers.current.values()) clearTimeout(timer);
    timers.current.clear();
  }, []);

  function showLoading(buttonId) {
    if (timers.current.has(buttonId)) return;
    setLoadingIds((current) => new Set(current).add(buttonId));
    const timer = setTimeout(() => {
      timers.current.delete(buttonId);
      setLoadingIds((current) => {
        const next = new Set(current);
        next.delete(buttonId);
        return next;
      });
    }, 3000);
    timers.current.set(buttonId, timer);
  }

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Boutons avec chargement</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Sparkles size={14} aria-hidden="true" />
          États de chargement
        </span>
      </header>

      {groups.map((group) => (
        <section key={group.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <h2 className="text-base font-semibold text-slate-700">{group.title}</h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {buttonVariants.map((variant) => {
              const buttonId = `${group.id}-${variant.id}`;
              const isLoading = loadingIds.has(buttonId);
              return (
                <button
                  key={buttonId}
                  type="button"
                  disabled={isLoading}
                  aria-busy={isLoading}
                  onClick={() => showLoading(buttonId)}
                  className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold shadow-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-wait disabled:opacity-80 ${variant.className} ${group.style === "ladda" ? "rounded-full" : ""}`}
                >
                  {isLoading ? <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> : null}
                  <span>{isLoading ? group.loadingLabel : "Lancer l’exemple"}</span>
                  {isLoading ? <span className="sr-only" role="status">Chargement</span> : null}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
