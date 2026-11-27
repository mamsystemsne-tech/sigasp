"use client";

import { useRef, useState } from "react";
import { Star } from "lucide-react";

const colorSizes = [
  { name: "Principale", color: "text-violet-600", size: 18 },
  { name: "Secondaire", color: "text-slate-600", size: 20 },
  { name: "Avertissement", color: "text-amber-500", size: 22 },
  { name: "Succès", color: "text-emerald-600", size: 24 },
  { name: "Information", color: "text-cyan-600", size: 26 },
  { name: "Danger", color: "text-rose-600", size: 28 },
  { name: "Sombre", color: "text-slate-900", size: 30 },
];

function formatRate(value) {
  return value.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

function StarRating({ label, value, max, onChange, color, size }) {
  const buttons = useRef([]);
  const selectedValue = Math.max(1, Math.min(max, Math.round(value)));

  function handleKeyDown(event, index) {
    let nextValue;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") nextValue = Math.min(max, index + 2);
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") nextValue = Math.max(1, index);
    else if (event.key === "Home") nextValue = 1;
    else if (event.key === "End") nextValue = max;
    else return;
    event.preventDefault();
    onChange(nextValue);
    buttons.current[nextValue - 1]?.focus();
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div role="radiogroup" aria-label={label} className="flex items-center gap-0.5">
        {Array.from({ length: max }, (_, index) => {
          const rate = index + 1;
          const checked = rate === selectedValue;
          const fill = Math.max(0, Math.min(1, value - index)) * 100;
          return (
            <button
              key={`${label}-${rate}`}
              ref={(element) => { buttons.current[index] = element; }}
              type="button"
              role="radio"
              aria-label={`${rate} sur ${max}`}
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(rate)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className="rounded-sm p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-violet-700"
            >
              <span aria-hidden="true" className="relative inline-block leading-none">
                <Star size={size} className="text-slate-200" />
                <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill}%` }}>
                  <Star size={size} className={`${color} fill-current`} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <output aria-live="polite" className="text-sm font-medium text-slate-600">
        Note : {formatRate(value)}
      </output>
    </div>
  );
}

function HeartRating({ value }) {
  return (
    <div role="img" aria-label={`Note ${formatRate(value)} sur 5`} className="flex items-center gap-0.5">
      {Array.from({ length: 5 }, (_, index) => {
        const fill = Math.max(0, Math.min(1, value - index)) * 100;
        return (
          <span key={index} aria-hidden="true" className="relative inline-block text-[18px] leading-none text-rose-200">
            ♥
            <span className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-rose-600" style={{ width: `${fill}%` }}>
              ♥
            </span>
          </span>
        );
      })}
    </div>
  );
}

export function RatingPage() {
  const [currentRate, setCurrentRate] = useState(8);
  const [heartRating, setHeartRating] = useState(3);
  const [demoRating, setDemoRating] = useState(4.4);

  return (
    <main className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
          <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Notation</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Star size={14} aria-hidden="true" />
          Avis utilisateur
        </span>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Composant de notation</h2>
        <p className="mt-1 text-sm text-slate-500">Choisissez une note de 1 à 10. Utilisez les flèches, Home ou End au clavier.</p>
        <div className="mt-4">
          <StarRating label="Note sur 10" value={currentRate} max={10} onChange={setCurrentRate} color="text-violet-600" size={18} />
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Notation décimale personnalisée</h2>
        <p className="mt-1 text-sm text-slate-500">Aperçu en cœurs avec remplissage fractionnaire et notes prédéfinies.</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <HeartRating value={heartRating} />
          <output aria-live="polite" className="text-sm font-medium text-slate-600">Note : {formatRate(heartRating)}</output>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {[1.35, 4.72].map((rate) => (
            <button
              key={rate}
              type="button"
              aria-pressed={heartRating === rate}
              onClick={() => setHeartRating(rate)}
              className="min-h-9 rounded-full border border-violet-300 px-3 text-sm font-medium text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"
            >
              {formatRate(rate)}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)]">
        <h2 className="text-base font-semibold text-slate-700">Couleurs et tailles</h2>
        <p className="mt-1 text-sm text-slate-500">Toutes les variantes partagent la même note : {formatRate(demoRating)} sur 5.</p>
        <div className="mt-4 space-y-4">
          {colorSizes.map(({ name, color, size }) => (
            <StarRating
              key={name}
              label={`Note partagée, ${name.toLowerCase()}, ${size} pixels`}
              value={demoRating}
              max={5}
              onChange={setDemoRating}
              color={color}
              size={size}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
