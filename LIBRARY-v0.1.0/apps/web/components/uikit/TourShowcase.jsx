"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

const steps = [
  { title: "Navigation", content: "Les pages migrées sont regroupées dans la navigation latérale.", target: 0 },
  { title: "Contenu de page", content: "Chaque écran conserve ses sections Gull et ses états accessibles.", target: 1 },
  { title: "Exemple de configuration", content: "Un parcours guidé associe un titre, un texte et une cible de page.", target: 2 },
];

const snippet = `const tour = [\n  { title: "Navigation", target: "navigation" },\n  { title: "Contenu", target: "content" },\n  { title: "Configuration", target: "example" },\n];`;

export function TourShowcase() {
  const [step, setStep] = useState(null);
  const startButtonRef = useRef(null);
  const stepRefs = useRef([]);
  const wasActive = useRef(false);
  const current = step === null ? null : steps[step];

  useEffect(() => {
    if (step === null) {
      if (wasActive.current) startButtonRef.current?.focus();
      wasActive.current = false;
      return undefined;
    }

    wasActive.current = true;
    stepRefs.current[step]?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") setStep(null);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [step]);

  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Aide</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Parcours guidé</h1></header>
    <section aria-label="Commandes du parcours" className="flex flex-wrap items-center gap-3 rounded-md border border-slate-200 bg-white p-5 shadow-sm">
      {step === null ? <button ref={startButtonRef} type="button" onClick={() => setStep(0)} className="min-h-10 rounded bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Démarrer le parcours</button> : <>
        <p className="min-w-40 flex-1 text-sm text-slate-600" aria-live="polite">Étape {step + 1} sur {steps.length} · {current.title} — {current.content}</p>
        <button type="button" disabled={step === 0} onClick={() => setStep((value) => value - 1)} className="inline-flex min-h-10 items-center gap-2 rounded border border-slate-200 px-3 text-sm text-slate-700 disabled:cursor-not-allowed disabled:text-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"><ArrowLeft size={15} aria-hidden="true" />Précédent</button>
        {step < steps.length - 1 ? <button type="button" onClick={() => setStep((value) => value + 1)} className="inline-flex min-h-10 items-center gap-2 rounded bg-violet-700 px-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Suivant<ArrowRight size={15} aria-hidden="true" /></button> : <button type="button" onClick={() => setStep(null)} className="min-h-10 rounded bg-emerald-700 px-3 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">Terminer</button>}
        <button type="button" onClick={() => setStep(null)} aria-label="Fermer le parcours" className="grid size-10 place-items-center rounded text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600"><X size={16} aria-hidden="true" /></button>
      </>}
    </section>
    <div className="grid min-w-0 gap-5 lg:grid-cols-3">
      {steps.map((item, index) => <section key={item.title} ref={(element) => { stepRefs.current[index] = element; }} tabIndex={-1} aria-current={step === index ? "step" : undefined} className={`min-w-0 rounded-md border bg-white p-5 shadow-sm outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 ${step === index ? "border-violet-500 ring-2 ring-violet-200" : "border-slate-200"}`}>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Étape {index + 1}</p><h2 className="mt-2 text-base font-semibold text-slate-700">{item.title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{item.content}</p>
        {index === 2 && <pre className="mt-4 overflow-x-auto rounded bg-slate-900 p-3 text-xs leading-5 text-slate-100"><code>{snippet}</code></pre>}
      </section>)}
    </div>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : tour.html · parcours de démonstration local, sans bibliothèque tierce</p>
  </main>;
}
