"use client";

import { useState } from "react";

const buttonVariants = [
  { id: "primary", label: "Primaire", solid: "bg-violet-600 text-white hover:bg-violet-700", outline: "border-violet-600 text-violet-700 hover:bg-violet-50" },
  { id: "secondary", label: "Secondaire", solid: "bg-slate-600 text-white hover:bg-slate-700", outline: "border-slate-500 text-slate-700 hover:bg-slate-50" },
  { id: "success", label: "Succès", solid: "bg-emerald-600 text-white hover:bg-emerald-700", outline: "border-emerald-600 text-emerald-700 hover:bg-emerald-50" },
  { id: "danger", label: "Danger", solid: "bg-rose-600 text-white hover:bg-rose-700", outline: "border-rose-600 text-rose-700 hover:bg-rose-50" },
  { id: "warning", label: "Avertissement", solid: "bg-amber-400 text-slate-900 hover:bg-amber-500", outline: "border-amber-500 text-amber-700 hover:bg-amber-50" },
  { id: "info", label: "Information", solid: "bg-cyan-600 text-white hover:bg-cyan-700", outline: "border-cyan-600 text-cyan-700 hover:bg-cyan-50" },
  { id: "light", label: "Clair", solid: "border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200" },
  { id: "dark", label: "Sombre", solid: "bg-slate-900 text-white hover:bg-slate-800", outline: "border-slate-800 text-slate-900 hover:bg-slate-100" },
];

const baseButtonClass = "inline-flex min-h-10 items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700";
const groupOptions = ["Gauche (coché par défaut)", "Centre", "Droite"];
const blockButtons = ["primary", "success", "warning"];
const sizeButtons = ["primary", "success", "warning"];

export function ButtonsPage() {
  const [checked, setChecked] = useState([true, false, false]);

  function toggleGroupOption(index) {
    setChecked((current) => current.map((value, itemIndex) => (itemIndex === index ? !value : value)));
  }

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Boutons</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          Exemples de boutons Gull
        </span>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Boutons pleins</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {buttonVariants.map(({ id, label, solid }) => (
            <button key={id} type="button" className={`${baseButtonClass} ${solid}`}>{label}</button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Boutons arrondis</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {buttonVariants.map(({ id, label, solid }) => (
            <button key={id} type="button" className={`${baseButtonClass} rounded-full ${solid}`}>{label}</button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Boutons contour</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {buttonVariants.filter(({ outline }) => outline).map(({ id, label, outline }) => (
            <button key={id} type="button" className={`${baseButtonClass} border bg-white ${outline}`}>{label}</button>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <h2 className="text-base font-semibold text-slate-700">Groupe de boutons</h2>
          <fieldset className="mt-4">
            <legend className="sr-only">Choisir les options du groupe de boutons</legend>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Groupe de boutons">
              {groupOptions.map((label, index) => (
                <label
                  key={label}
                  className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-violet-700 ${
                    checked[index]
                      ? "border-violet-700 bg-violet-700 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked[index]}
                    onChange={() => toggleGroupOption(index)}
                    className="h-4 w-4 shrink-0 accent-violet-700"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
          <h2 className="text-base font-semibold text-slate-700">Boutons pleine largeur</h2>
          <div className="mt-4 space-y-2">
            {blockButtons.map((id) => {
              const variant = buttonVariants.find((item) => item.id === id);
              return (
                <button key={id} type="button" className={`${baseButtonClass} w-full ${variant.solid}`}>
                  {variant.label}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Boutons petits et grands</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {sizeButtons.map((id) => {
            const variant = buttonVariants.find((item) => item.id === id);
            return (
              <button key={id} type="button" className={`${baseButtonClass} min-h-8 px-3 py-1 text-xs ${variant.solid}`}>
                {variant.label}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {sizeButtons.map((id) => {
            const variant = buttonVariants.find((item) => item.id === id);
            return (
              <button key={id} type="button" className={`${baseButtonClass} min-h-12 px-5 py-3 text-base ${variant.solid}`}>
                {variant.label}
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
