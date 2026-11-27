"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, CloudDownload, Wallet } from "lucide-react";

const examples = [
  { title: "Menu sous le bouton", placement: "left-0 top-full mt-2" },
  { title: "Menu aligné à droite", placement: "right-0 top-full mt-2" },
  { title: "Menu au-dessus", placement: "bottom-0 left-0 mb-2" },
  { title: "Menu à gauche", placement: "right-full top-0 mr-2" },
  { title: "Menu à droite", placement: "left-full top-0 ml-2" },
  { title: "Éléments actif et désactivé", placement: "left-0 top-full mt-2", states: true },
  { title: "Bouton partagé", placement: "left-0 top-full mt-2", kind: "split" },
  { title: "Menu avec bouton icône", placement: "right-0 top-full mt-2", kind: "icon" },
  { title: "Menu avec options iconifiées", placement: "left-0 top-full mt-2", kind: "item-icons" },
];

const colorVariants = [
  { label: "Principale", color: "bg-violet-700 hover:bg-violet-800" },
  { label: "Secondaire", color: "bg-slate-700 hover:bg-slate-800" },
  { label: "Succès", color: "bg-emerald-700 hover:bg-emerald-800" },
  { label: "Information", color: "bg-cyan-700 hover:bg-cyan-800" },
  { label: "Avertissement", color: "bg-amber-600 hover:bg-amber-700" },
  { label: "Danger", color: "bg-rose-700 hover:bg-rose-800" },
];

function useDropdownDismiss(ref) {
  useEffect(() => {
    function closeOnOutsidePointer(event) {
      const dropdown = ref.current;
      if (dropdown?.open && !dropdown.contains(event.target)) dropdown.open = false;
    }
    function closeOnEscape(event) {
      const dropdown = ref.current;
      if (event.key !== "Escape" || event.defaultPrevented || !dropdown?.open) return;
      event.preventDefault();
      dropdown.open = false;
      dropdown.querySelector("summary")?.focus();
    }
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [ref]);
}

function ColoredDropdown({ variant, onSelect }) {
  const ref = useRef(null);
  useDropdownDismiss(ref);
  return <details ref={ref} className="group relative inline-block">
    <summary aria-label={`Ouvrir le menu ${variant.label}`} className={`flex min-h-10 cursor-pointer list-none items-center gap-2 rounded px-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 [&::-webkit-details-marker]:hidden ${variant.color}`}>
      {variant.label}<ChevronDown size={15} aria-hidden="true" className="transition-transform group-open:rotate-180" />
    </summary>
    <div role="group" aria-label={`Options ${variant.label}`} className="absolute start-0 top-full z-30 mt-2 min-w-44 rounded-md border border-slate-200 bg-white p-1 shadow-xl">
      {["Action", "Autre action", "Action séparée"].map((item) => <button key={item} type="button" onClick={() => { onSelect(`${variant.label} : ${item}`); if (ref.current) { ref.current.open = false; ref.current.querySelector("summary")?.focus(); } }} className="block min-h-10 w-full rounded px-3 py-2 text-start text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600">{item}</button>)}
    </div>
  </details>;
}

function DropdownExample({ config, index }) {
  const ref = useRef(null);
  useDropdownDismiss(ref);
  const [selected, setSelected] = useState("Aucun élément sélectionné");
  const items = config.states ? ["Lien actif", "Lien désactivé", "Action disponible"] : config.kind === "item-icons" ? ["Action", "Autre action", "Autre option"] : ["Action", "Autre action", "Séparateur", "Dernière action"];
  const isSplit = config.kind === "split";
  const isIcon = config.kind === "icon";
  const choosePrimary = () => setSelected("Action principale activée localement");
  return <section className="relative min-w-0 rounded-md border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby={`dropdown-heading-${index}`}>
    <h2 id={`dropdown-heading-${index}`} className="mb-4 text-sm font-semibold text-slate-700">{config.title}</h2>
    <div className="inline-flex items-start">
      {isSplit && <button type="button" onClick={choosePrimary} className="min-h-10 rounded-s bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Action principale</button>}
      <details ref={ref} className="group relative inline-block">
      <summary aria-label={`Ouvrir le menu : ${config.title}`} className={`flex min-h-10 cursor-pointer list-none items-center justify-center gap-2 ${isIcon ? "size-10 rounded bg-violet-700 text-white hover:bg-violet-800" : isSplit ? "rounded-e border-s border-violet-500 bg-violet-700 px-3 text-white hover:bg-violet-800" : "rounded bg-violet-700 px-4 text-white hover:bg-violet-800"} text-sm font-semibold focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 [&::-webkit-details-marker]:hidden`}>
        {isIcon ? <Bell size={17} aria-hidden="true" /> : isSplit ? <span className="sr-only">Ouvrir le menu</span> : "Options"}
        {!isIcon && <ChevronDown size={15} aria-hidden="true" className="transition-transform group-open:rotate-180" />}
      </summary>
      <div role="group" aria-label={`Options : ${config.title}`} className={`absolute z-30 min-w-48 max-w-[calc(100vw-3rem)] rounded-md border border-slate-200 bg-white p-1 shadow-xl ${config.placement}`}>
        {items.map((item, itemIndex) => {
          const disabled = config.states && itemIndex === 1;
          const divider = item === "Séparateur";
          const ItemIcon = [Bell, CloudDownload, Wallet][itemIndex];
          if (divider) return <div key={item} role="separator" className="my-1 border-t border-slate-100" />;
          return <button key={item} type="button" disabled={disabled} aria-current={config.states && itemIndex === 0 ? "true" : undefined} onClick={() => { setSelected(item); if (ref.current) { ref.current.open = false; ref.current.querySelector("summary")?.focus(); } }} className={`flex min-h-10 w-full items-center gap-2 rounded px-3 py-2 text-start text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 ${disabled ? "cursor-not-allowed text-slate-300" : config.states && itemIndex === 0 ? "bg-violet-50 font-semibold text-violet-800" : "text-slate-600 hover:bg-slate-50"}`}>{config.kind === "item-icons" && <ItemIcon size={15} aria-hidden="true" />}{item}</button>;
        })}
      </div>
      </details>
    </div>
    <p className="mt-4 min-h-5 text-xs text-slate-500" aria-live="polite">{selected}</p>
  </section>;
}

export function DropdownShowcase() {
  const [colorSelection, setColorSelection] = useState("Aucune option colorée sélectionnée");
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Menus</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Menus déroulants</h1></header>
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">{examples.map((config, index) => <DropdownExample key={config.title} config={config} index={index} />)}</div>
    <section aria-labelledby="dropdown-colors-heading" className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      <h2 id="dropdown-colors-heading" className="text-sm font-semibold text-slate-700">Menus par couleur</h2>
      <p className="mt-1 text-sm text-slate-500">Variantes de boutons Gull, avec actions locales uniquement.</p>
      <div className="mt-4 flex flex-wrap gap-3">{colorVariants.map((variant) => <ColoredDropdown key={variant.label} variant={variant} onSelect={setColorSelection} />)}</div>
      <p className="mt-4 text-xs text-slate-500" aria-live="polite">{colorSelection}</p>
    </section>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : dropdown.html · commandes locales sans navigation métier</p>
  </main>;
}
