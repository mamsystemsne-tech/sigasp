"use client";

import { useRef, useState } from "react";

const fields = [
  { name: "firstName", label: "Prénom", placeholder: "Votre prénom", columns: "md:col-span-1", message: "Saisissez votre prénom." },
  { name: "lastName", label: "Nom", placeholder: "Votre nom", columns: "md:col-span-1", message: "Saisissez votre nom." },
  { name: "username", label: "Nom d’utilisateur", placeholder: "Nom d’utilisateur", columns: "md:col-span-1", message: "Choisissez un nom d’utilisateur." },
  { name: "city", label: "Ville", placeholder: "Ville", columns: "md:col-span-2", message: "Saisissez une ville." },
  { name: "state", label: "Région", placeholder: "Région", columns: "md:col-span-1", message: "Saisissez une région." },
  { name: "zip", label: "Code postal", placeholder: "Code postal", columns: "md:col-span-1", message: "Saisissez un code postal." },
];

const initialValues = Object.fromEntries(fields.map(({ name }) => [name, ""]));

function ValidationCard({ variant, title, description }) {
  const formRef = useRef(null);
  const [values, setValues] = useState(initialValues);
  const [agreed, setAgreed] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [result, setResult] = useState("");

  function submit(event) {
    event.preventDefault();
    setAttempted(true);
    setResult("");

    const firstMissingField = fields.find(({ name }) => !values[name].trim());
    if (!formRef.current.checkValidity() || firstMissingField || !agreed) {
      setResult("Corrigez les champs signalés avant de continuer.");
      const firstInvalidControl = firstMissingField
        ? formRef.current.elements.namedItem(firstMissingField.name)
        : formRef.current.querySelector(":invalid");
      firstInvalidControl?.focus();
      return;
    }

    setResult("Validation locale réussie. Aucune donnée n’a été envoyée ni enregistrée.");
  }

  function clear() {
    setValues(initialValues);
    setAgreed(false);
    setAttempted(false);
    setResult("");
    formRef.current?.reset();
  }

  return (
    <section aria-labelledby={`${variant}-title`} className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 id={`${variant}-title`} className="text-[15px] font-semibold text-slate-700">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      </header>
      <form ref={formRef} noValidate onSubmit={submit} className="grid gap-4 p-5">
        <div className="grid min-w-0 gap-4 md:grid-cols-3">
          {fields.map(({ name, label, placeholder, columns, message }) => {
            const invalid = attempted && !values[name].trim();
            const id = `${variant}-${name}`;
            const feedbackId = `${id}-feedback`;

            return (
              <div key={name} className={`min-w-0 ${columns}`}>
                <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-600">{label}</label>
                <div className="flex min-w-0">
                  {name === "username" ? (
                    <span aria-hidden="true" className="flex min-h-11 shrink-0 items-center rounded-s-md border border-e-0 border-slate-200 bg-slate-50 px-3 text-sm text-slate-500">@</span>
                  ) : null}
                  <input
                    aria-describedby={invalid ? feedbackId : undefined}
                    aria-invalid={invalid || undefined}
                    autoComplete={name === "firstName" ? "given-name" : name === "lastName" ? "family-name" : "off"}
                    className={`min-h-11 min-w-0 w-full rounded-md border bg-white px-3.5 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${name === "username" ? "rounded-s-none" : ""} ${invalid ? "border-rose-500 focus:border-rose-500 focus:ring-rose-100" : "border-slate-200 focus:border-violet-500 focus:ring-violet-100"}`}
                    id={id}
                    name={name}
                    onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
                    placeholder={placeholder}
                    required
                    value={values[name]}
                  />
                </div>
                {invalid ? (
                  <p id={feedbackId} className={variant === "tooltip" ? "mt-1 rounded bg-rose-700 px-2 py-1 text-xs text-white" : "mt-1 text-xs text-rose-700"}>
                    {variant === "tooltip" && name === "username" ? "Choisissez un nom d’utilisateur valide." : message}
                  </p>
                ) : attempted && values[name].trim() ? (
                  <p className="mt-1 text-xs text-emerald-700">Champ renseigné.</p>
                ) : null}
              </div>
            );
          })}
        </div>

        <div>
          <label className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              aria-describedby={attempted && !agreed ? `${variant}-agreement-feedback` : undefined}
              aria-invalid={attempted && !agreed ? true : undefined}
              checked={agreed}
              className="size-4 accent-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
              onChange={(event) => setAgreed(event.target.checked)}
              required
              type="checkbox"
            />
            J’accepte les conditions de l’exemple
          </label>
          {attempted && !agreed ? (
            <p id={`${variant}-agreement-feedback`} className="mt-1 text-xs text-rose-700">Cochez la case pour valider l’exemple.</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="min-h-10 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
            Tester la validation
          </button>
          <button type="button" onClick={clear} className="min-h-10 rounded-md border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
            Effacer
          </button>
          <p aria-live="polite" className="text-xs text-slate-600 sm:basis-full">{result}</p>
        </div>
      </form>
    </section>
  );
}

export function FormValidationPage() {
  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Formulaires / Éléments</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Validation des formulaires</h1>
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Démonstration locale uniquement : les champs requis et l’accord sont contrôlés dans le navigateur. Aucun formulaire n’est envoyé, aucune donnée n’est enregistrée et cette vérification ne remplace pas une validation côté serveur.
      </aside>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <ValidationCard
          variant="feedback"
          title="Messages de validation"
          description="Les erreurs et champs renseignés apparaissent sous les contrôles."
        />
        <ValidationCard
          variant="tooltip"
          title="Messages compacts"
          description="Variante compacte inspirée des infobulles Gull ; les messages restent dans le flux pour préserver la lisibilité et l’accessibilité."
        />
      </div>
    </main>
  );
}
