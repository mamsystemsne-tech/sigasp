"use client";

import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

const steps = [
  { title: "Informations générales", description: "Présentation sans collecte personnelle", heading: "Informations générales" },
  { title: "Entreprise", description: "Choix d’exemple conservés localement", heading: "Informations sur l’entreprise" },
  { title: "Étape 3", description: "Étape financière omise", heading: "Étape 3 — omise" },
  { title: "Fin", description: "Fin du parcours local", heading: "Fin du parcours" },
];

const themes = ["default", "arrows", "circles", "dots"];
const themeLabels = { default: "Classique", arrows: "Flèches", circles: "Cercles", dots: "Points" };

function WizardHeader({ currentStep, theme, onStepChange }) {
  const dotTheme = theme === "dots";
  const circleTheme = theme === "circles";
  const arrowsTheme = theme === "arrows";

  return (
    <ol
      aria-label="Étapes de l’assistant"
      className={`grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4 ${dotTheme ? "sm:gap-4" : ""}`}
      data-theme={theme}
    >
      {steps.map((step, index) => {
        const active = currentStep === index;
        const complete = currentStep > index;
        const indicatorClass = dotTheme
          ? `size-3 ${active ? "bg-violet-700 ring-4 ring-violet-100" : complete ? "bg-emerald-600" : "bg-slate-300"}`
          : circleTheme
            ? `size-9 ${active ? "bg-violet-700 text-white" : complete ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`
            : `size-7 ${active ? "bg-violet-700 text-white" : complete ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`;
        const buttonClassName = dotTheme
          ? `flex min-h-16 w-full min-w-0 flex-col items-center justify-center gap-2 border-b-2 px-2 py-2 text-center transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${active ? "border-violet-700 text-violet-800" : complete ? "border-emerald-500 text-emerald-800" : "border-slate-200 text-slate-500"}`
          : arrowsTheme
            ? `flex min-h-16 w-full min-w-0 items-center gap-2 rounded-sm border border-s-4 px-3 py-2 text-start transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${active ? "border-violet-700 bg-violet-50 text-violet-900" : complete ? "border-emerald-500 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-600 hover:border-violet-200"}`
            : `flex min-h-16 w-full min-w-0 items-center gap-2 rounded-md border px-3 py-2 text-start transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 ${active ? "border-violet-700 bg-violet-700 text-white" : complete ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-slate-200 bg-white text-slate-600 hover:border-violet-200"}`;
        return (
          <li key={step.title} className="min-w-0">
            <button
              aria-current={active ? "step" : undefined}
              aria-controls={`wizard-step-${index + 1}`}
              className={buttonClassName}
              onClick={() => onStepChange(index)}
              type="button"
            >
              <span className={`flex shrink-0 items-center justify-center rounded-full text-xs font-bold ${indicatorClass}`}>
                {complete ? <Check aria-hidden="true" size={15} /> : index + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{step.title}</span>
                {!dotTheme && <span className={`block truncate text-xs ${active && !arrowsTheme ? "text-violet-100" : "text-slate-500"}`}>{step.description}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function StepContent({ currentStep, finished }) {
  const step = steps[currentStep];

  return (
    <section
      aria-labelledby="wizard-step-heading"
      aria-live="polite"
      className="min-h-64 rounded-md border border-slate-200 bg-white p-5 sm:p-7"
      id={`wizard-step-${currentStep + 1}`}
      role="tabpanel"
    >
      <h2 id="wizard-step-heading" className="border-b border-slate-200 pb-3 text-lg font-semibold text-slate-700">
        {step.heading}
      </h2>
      {currentStep === 3 ? (
        <div className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900">
          {finished
            ? "Parcours terminé localement. Aucune donnée n’a été envoyée ou enregistrée."
            : "Dernière étape de démonstration. Le bouton de fin confirme uniquement le parcours local."}
        </div>
      ) : currentStep === 2 ? (
        <p className="mt-5 max-w-2xl rounded-md border border-amber-200 bg-amber-50 p-4 text-sm leading-7 text-amber-900">
          La source Gull demande des informations de carte et un code de sécurité à cette étape. Elle est omise ; aucune donnée financière n’est demandée.
        </p>
      ) : currentStep === 1 ? (
        <div className="mt-5 grid min-w-0 gap-6 md:grid-cols-2">
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-semibold text-slate-700">Équipe</legend>
            <div className="space-y-3">
              {["Conception", "Développement", "Assurance qualité"].map((role) => (
                <label key={role} className="flex min-h-8 items-center gap-2 text-sm text-slate-600">
                  <input className="size-4 accent-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" defaultChecked type="checkbox" />
                  {role}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-semibold text-slate-700">Ancienneté de l’entreprise</legend>
            <div className="space-y-3">
              {["Moins d’un an", "1 à 5 ans", "Plus de 5 ans"].map((age) => (
                <label key={age} className="flex min-h-8 items-center gap-2 text-sm text-slate-600">
                  <input className="size-4 accent-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" name="company-age" type="radio" />
                  {age}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      ) : (
        <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600">
          La source Gull recueille des renseignements personnels dans cette étape. Les champs nom, adresse e-mail et téléphone ne sont pas repris ici.
        </p>
      )}
    </section>
  );
}

export function FormWizardPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const [theme, setTheme] = useState("default");
  const [finished, setFinished] = useState(false);

  function goToStep(index) {
    setCurrentStep(Math.max(0, Math.min(index, steps.length - 1)));
    setFinished(false);
  }

  function resetWizard() {
    setCurrentStep(0);
    setFinished(false);
  }

  return (
    <div className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Formulaires / Éléments</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Assistant à étapes</h1>
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Démonstration d’interface uniquement : les étapes ne transmettent ni ne conservent de données. Aucun moyen de paiement ou renseignement personnel n’est demandé.
      </aside>

      <div className="flex min-w-0 flex-col gap-4 rounded-md border border-slate-200/80 bg-white p-4 shadow-[0_2px_8px_rgba(0,0,0,0.035)] sm:flex-row sm:items-end sm:justify-between">
        <label className="block w-full min-w-0 text-sm font-medium text-slate-600 sm:max-w-xs" htmlFor="wizard-theme">
          Thème
          <select
            className="mt-1.5 min-h-11 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100"
            id="wizard-theme"
            onChange={(event) => setTheme(event.target.value)}
            value={theme}
          >
            {themes.map((name) => <option key={name} value={name}>{themeLabels[name]}</option>)}
          </select>
        </label>
        <div aria-label="Commandes de navigation de l’assistant" className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto" role="group">
          <button
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-md border border-slate-200 px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            disabled={currentStep === 0}
            onClick={() => goToStep(currentStep - 1)}
            type="button"
          >
            <ChevronLeft aria-hidden="true" size={16} /> Étape précédente
          </button>
          <button
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-md border border-slate-200 px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            disabled={currentStep === steps.length - 1}
            onClick={() => goToStep(currentStep + 1)}
            type="button"
          >
            Étape suivante <ChevronRight aria-hidden="true" size={16} />
          </button>
          <button
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-md border border-rose-200 px-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
            onClick={resetWizard}
            type="button"
          >
            <RotateCcw aria-hidden="true" size={15} /> Réinitialiser l’assistant
          </button>
        </div>
      </div>

      <section aria-label="Assistant Gull à quatre étapes" className="min-w-0 space-y-4 rounded-md border border-slate-200/80 bg-slate-50 p-4 sm:p-5">
        <WizardHeader currentStep={currentStep} onStepChange={goToStep} theme={theme} />
        <StepContent currentStep={currentStep} finished={finished} />
        <div className="flex flex-wrap justify-end gap-2">
          {currentStep === steps.length - 1 ? (
            <button className="inline-flex min-h-10 items-center gap-2 rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700" onClick={() => setFinished(true)} type="button">
              <Check aria-hidden="true" size={16} /> Terminer
            </button>
          ) : (
            <button className="inline-flex min-h-10 items-center gap-1 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" onClick={() => goToStep(currentStep + 1)} type="button">
              Suivant <ChevronRight aria-hidden="true" size={16} />
            </button>
          )}
        </div>
        <p aria-live="polite" className="sr-only">{finished ? "Assistant terminé localement." : `Étape ${currentStep + 1} sur ${steps.length}.`}</p>
      </section>

      <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">
        LIBRARY · Assistant Gull adapté ; aucun plugin SmartWizard ou envoi métier n’est connecté.
      </footer>
    </div>
  );
}
