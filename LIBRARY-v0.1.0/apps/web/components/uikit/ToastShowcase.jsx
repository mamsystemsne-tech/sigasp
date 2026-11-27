"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

const tones = {
  success: ["Succès", "border-emerald-200 bg-emerald-50 text-emerald-950"],
  info: ["Information", "border-sky-200 bg-sky-50 text-sky-950"],
  warning: ["Avertissement", "border-amber-200 bg-amber-50 text-amber-950"],
  error: ["Erreur", "border-rose-200 bg-rose-50 text-rose-950"],
};
const positions = [
  ["Haut gauche", "top-4 left-4"], ["Haut centre", "top-4 left-1/2 -translate-x-1/2"], ["Haut droite", "top-4 right-4"],
  ["Haut pleine largeur", "top-4 left-4 right-4"], ["Bas gauche", "bottom-4 left-4"], ["Bas centre", "bottom-4 left-1/2 -translate-x-1/2"],
  ["Bas droite", "bottom-4 right-4"], ["Bas pleine largeur", "bottom-4 left-4 right-4"],
];

function Panel({ title, children }) {
  return <section className="min-w-0 rounded-md border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-sm font-semibold text-slate-700">{title}</h2>{children}</section>;
}

export function ToastShowcase({ variant }) {
  const bootstrap = variant === "bootstrap";
  const [toasts, setToasts] = useState([]);
  const [position, setPosition] = useState(positions[2][1]);
  const [removableToastId, setRemovableToastId] = useState(null);
  const [animatedToastId, setAnimatedToastId] = useState(null);
  const timers = useRef(new Map());
  const removalTimers = useRef(new Map());
  const sequence = useRef(0);

  function removeImmediately(id) {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
    const removalTimer = removalTimers.current.get(id);
    if (removalTimer) window.clearTimeout(removalTimer);
    removalTimers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }
  function dismiss(id, { animate = false } = {}) {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
    if (!animate) return removeImmediately(id);
    setToasts((current) => current.map((toast) => toast.id === id ? { ...toast, closing: true } : toast));
    const priorRemoval = removalTimers.current.get(id);
    if (priorRemoval) window.clearTimeout(priorRemoval);
    removalTimers.current.set(id, window.setTimeout(() => removeImmediately(id), 180));
  }
  function notify(tone = "info", options = {}) {
    const id = ++sequence.current;
    const timeout = options.sticky ? 0 : (options.timeout ?? (bootstrap ? (options.persistent ? 0 : 4000) : 4000));
    const toast = { id, tone, title: options.title ?? tones[tone][0], message: "Notification d’exemple affichée localement.", timeout, persistent: timeout === 0, close: options.close ?? true, progress: options.progress ?? false, position: options.position ?? position, animation: options.animation ?? "fade" };
    setToasts((current) => [...current, toast]);
    if (timeout) timers.current.set(id, window.setTimeout(() => dismiss(id), timeout));
    return id;
  }
  useEffect(() => () => {
    for (const timer of timers.current.values()) window.clearTimeout(timer);
    timers.current.clear();
    for (const timer of removalTimers.current.values()) window.clearTimeout(timer);
    removalTimers.current.clear();
  }, []);

  const heading = bootstrap ? "Toast Bootstrap" : "Notifications Toastr";
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Notifications</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">{heading}</h1></header>
    {bootstrap ? <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Toast persistant"><p className="mb-4 text-sm text-slate-500">La notification reste visible jusqu’à sa fermeture.</p><button type="button" onClick={() => notify("info", { persistent: true, title: "Toast persistant" })} className="min-h-10 rounded bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Afficher</button></Panel>
      <Panel title="Toast temporaire"><p className="mb-4 text-sm text-slate-500">La notification se ferme automatiquement après quelques secondes.</p><button type="button" onClick={() => notify("success", { title: "Toast temporaire" })} className="min-h-10 rounded border border-emerald-600 px-4 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700">Afficher</button></Panel>
    </div> : <div className="grid min-w-0 gap-5 lg:grid-cols-2">
      <Panel title="Types de notification"><div className="flex flex-wrap gap-2">{Object.entries(tones).map(([tone, [label]]) => <button key={tone} type="button" onClick={() => notify(tone)} className="min-h-10 rounded border border-slate-300 px-3 text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">{label}</button>)}</div></Panel>
      <Panel title="Position"><div className="grid grid-cols-2 gap-2">{positions.map(([label, value]) => <button key={value} type="button" aria-pressed={position === value} onClick={() => setPosition(value)} className={`min-h-10 rounded border px-2 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 ${position === value ? "border-violet-700 bg-violet-50 font-semibold text-violet-800" : "border-slate-200 text-slate-600"}`}>{label}</button>)}</div><button type="button" onClick={() => notify("info", { title: "Position choisie" })} className="mt-3 min-h-10 rounded bg-sky-700 px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700">Afficher à cette position</button></Panel>
      <Panel title="Options de fermeture et durée"><div className="flex flex-wrap gap-2">{[
        ["Bouton de fermeture", { close: true }], ["Barre de progression", { progress: true }], ["Notification persistante", { sticky: true }],
        ["Durée courte", { timeout: 600 }], ["Durée longue", { timeout: 6000 }], ["Transition glissée", { animation: "slide" }],
      ].map(([label, options]) => <button key={label} type="button" onClick={() => notify("info", { title: label, ...options })} className="min-h-10 rounded border border-slate-200 px-3 text-sm text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">{label}</button>)}</div></Panel>
      <Panel title="Effacer et supprimer"><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setRemovableToastId(notify("info", { sticky: true, title: "Toast à retirer" }))} className="min-h-10 rounded border border-sky-300 px-3 text-sm text-sky-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-700">Afficher pour retrait immédiat</button><button type="button" disabled={!removableToastId} onClick={() => { dismiss(removableToastId); setRemovableToastId(null); }} className="min-h-10 rounded border border-sky-300 px-3 text-sm text-sky-900 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-700">Retirer sans animation</button><button type="button" onClick={() => setAnimatedToastId(notify("info", { sticky: true, title: "Toast à effacer avec animation" }))} className="min-h-10 rounded border border-violet-300 px-3 text-sm text-violet-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Afficher pour effacement animé</button><button type="button" disabled={!animatedToastId} onClick={() => { dismiss(animatedToastId, { animate: true }); setAnimatedToastId(null); }} className="min-h-10 rounded border border-violet-300 px-3 text-sm text-violet-900 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Effacer avec animation</button><button type="button" onClick={() => { for (const item of toasts) dismiss(item.id, { animate: true }); }} className="min-h-10 rounded border border-rose-300 px-3 text-sm text-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-700">Effacer toutes avec animation</button></div></Panel>
    </div>}
    <div className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : {bootstrap ? "bootstrap.toast.html" : "toastr.html"} · aucun message n’est envoyé à un service externe</div>
    {toasts.map((toast) => <div key={toast.id} className={`fixed z-[100] w-[min(22rem,calc(100vw-2rem))] ${toast.position}`} role="status" aria-live={toast.tone === "error" ? "assertive" : "polite"}>
      <div className={`relative overflow-hidden rounded-md border p-4 shadow-lg ${tones[toast.tone][1]} ${toast.closing ? "animate-[toast-fade-out_180ms_ease-in_forwards]" : toast.animation === "slide" ? "animate-[toast-slide-in_220ms_ease-out]" : "animate-[toast-fade-in_180ms_ease-out]"}`}>
        <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold">{toast.title}</p><p className="mt-1 text-sm leading-5">{toast.message}</p></div>{toast.close && <button type="button" onClick={() => dismiss(toast.id)} aria-label="Fermer la notification" className="rounded p-1 hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-current"><X size={16} aria-hidden="true" /></button>}</div>
        {toast.progress && toast.timeout > 0 && <div className="absolute inset-x-0 bottom-0 h-1 bg-black/10"><div className="h-full origin-left animate-[toast-progress_linear_forwards] bg-current" style={{ animationDuration: `${toast.timeout}ms` }} /></div>}
      </div>
    </div>)}
  </main>;
}
