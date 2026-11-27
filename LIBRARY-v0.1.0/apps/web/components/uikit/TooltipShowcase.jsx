"use client";

import { useEffect, useRef, useState } from "react";

const directions = ["top", "right", "bottom", "left"];
const directionClasses = {
  top: "bottom-full left-1/2 mb-2 -translate-x-1/2",
  right: "left-full top-1/2 ml-2 -translate-y-1/2",
  bottom: "left-1/2 top-full mt-2 -translate-x-1/2",
  left: "right-full top-1/2 mr-2 -translate-y-1/2",
};
const colors = ["bg-slate-800", "bg-violet-700", "bg-sky-700", "bg-emerald-700"];

function TipButton({ label, placement, color = "bg-violet-700", trigger = "both", content = "Info-bulle de démonstration", animated = false, delayMs = 0, id }) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const showTimer = useRef(null);
  const hover = trigger === "hover" || trigger === "both";
  const click = trigger === "click" || trigger === "manual";
  function showAfterDelay() {
    if (showTimer.current) window.clearTimeout(showTimer.current);
    if (delayMs > 0) showTimer.current = window.setTimeout(() => setOpen(true), delayMs);
    else setOpen(true);
  }
  function hideNow() {
    if (showTimer.current) window.clearTimeout(showTimer.current);
    showTimer.current = null;
    setOpen(false);
  }
  useEffect(() => {
    return () => { if (showTimer.current) window.clearTimeout(showTimer.current); };
  }, []);
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") {
        if (showTimer.current) window.clearTimeout(showTimer.current);
        showTimer.current = null;
        setOpen(false);
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);
  return <span className="relative inline-flex">
    <button type="button" aria-describedby={open ? id : undefined} aria-expanded={click ? open : undefined}
      onMouseEnter={hover ? () => { setHovered(true); showAfterDelay(); } : undefined}
      onMouseLeave={hover ? () => { setHovered(false); if (trigger !== "both" || !focused) hideNow(); } : undefined}
      onFocus={trigger === "both" || trigger === "focus" ? () => { setFocused(true); showAfterDelay(); } : undefined}
      onBlur={trigger === "both" || trigger === "focus" ? () => { setFocused(false); if (trigger !== "both" || !hovered) hideNow(); } : undefined}
      onClick={click ? () => setOpen((value) => !value) : undefined}
      className={`min-h-10 rounded px-3 text-sm font-semibold text-white hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 ${color}`}>{label}</button>
    {open && <span id={id} role="tooltip" className={`pointer-events-none absolute z-40 w-max max-w-52 rounded px-3 py-2 text-center text-xs leading-5 text-white shadow-lg ${colors[directions.indexOf(placement) % colors.length]} ${directionClasses[placement]} ${animated ? "animate-[tooltip-fade-in_160ms_ease-out]" : ""}`}>{content}</span>}
  </span>;
}

function Panel({ title, children }) {
  return <section className="min-w-0 overflow-visible rounded-md border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-sm font-semibold text-slate-700">{title}</h2><div className="flex min-h-24 flex-wrap items-center justify-center gap-x-8 gap-y-10 px-5 py-8">{children}</div></section>;
}

export function TooltipShowcase() {
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Aide contextuelle</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Info-bulles</h1></header>
    <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <Panel title="Quatre placements">{directions.map((placement) => <TipButton key={placement} id={`tip-basic-${placement}`} label={placement} placement={placement} color="bg-slate-700" content={`Info-bulle en ${placement}`} />)}</Panel>
      <Panel title="Variantes de couleur">{directions.map((placement, i) => <TipButton key={placement} id={`tip-color-${placement}`} label={placement} placement={placement} color={colors[i]} content={`Aide en ${placement}`} />)}</Panel>
      <Panel title="Déclencheurs">{[
        ["Au clic", "click"], ["Au focus", "focus"], ["Au survol ou focus", "both"], ["Manuel", "manual"],
      ].map(([label, trigger]) => <TipButton key={trigger} id={`tip-trigger-${trigger}`} label={label} placement="top" trigger={trigger} animated content={`Déclenchement : ${label.toLowerCase()}`} />)}</Panel>
      <Panel title="Options">{[
        ["Avec animation", true], ["Sans animation", false], ["Délai de 1 seconde", true, 1000], ["Texte accessible", false],
      ].map(([label, animated, delayMs = 0], i) => <TipButton key={label} id={`tip-option-${i}`} label={label} placement={directions[i]} animated={animated} delayMs={delayMs} content={label === "Délai de 1 seconde" ? "Cette aide apparaît après une seconde de focus ou de survol." : "Texte simple, sans HTML injecté."} />)}</Panel>
    </div>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : tooltip.html · contenu texte sans HTML injecté</p>
  </main>;
}
