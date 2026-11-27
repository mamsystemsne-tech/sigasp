"use client";

import { useRef, useState } from "react";

const fields = [
  { id: "first-name", label: "Prénom", placeholder: "Saisir un prénom", type: "text", autoComplete: "given-name" },
  { id: "last-name", label: "Nom", placeholder: "Saisir un nom", type: "text", autoComplete: "family-name" },
  { id: "email", label: "Adresse e-mail", placeholder: "nom@exemple.fr", type: "email", autoComplete: "email" },
  { id: "phone", label: "Téléphone", placeholder: "Saisir un numéro", type: "tel", autoComplete: "tel" },
  { id: "website", label: "Site web", placeholder: "https://exemple.fr", type: "url", autoComplete: "url" },
  { id: "birth-date", label: "Date de naissance", type: "date", autoComplete: "bday" },
];

const switchLabels = ["Primaire", "Secondaire", "Succès", "Avertissement", "Danger", "Clair", "Sombre"];
const checkboxLabels = ["Primaire", "Secondaire", "Succès", "Avertissement", "Danger", "Information", "Sombre"];
const radioLabels = ["Primaire", "Secondaire", "Succès", "Avertissement", "Danger", "Clair", "Sombre"];

function InputCard({ rounded = false }) {
  const [message, setMessage] = useState("");
  const fieldsRef = useRef(null);
  const inputClass = `mt-1.5 min-h-11 w-full border border-slate-200 bg-white px-3.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100 ${rounded ? "rounded-full" : "rounded-md"}`;
  const suffix = rounded ? "-rounded" : "";

  return (
    <section aria-labelledby={`form-inputs${suffix}`} className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 id={`form-inputs${suffix}`} className="text-[15px] font-semibold text-slate-700">
          {rounded ? "Champs arrondis" : "Champs de formulaire"}
        </h2>
      </div>
      <div
        ref={fieldsRef}
        className="grid gap-x-5 gap-y-4 p-5 sm:grid-cols-2"
      >
        {fields.map(({ id, label, placeholder, type, autoComplete }, index) => (
          <label key={`${id}${suffix}`} className="block min-w-0 text-sm font-medium text-slate-600" htmlFor={`${id}${suffix}`}>
            {label}
            <input
              autoComplete={autoComplete}
              className={inputClass}
              id={`${id}${suffix}`}
              name={`${id}${suffix}`}
              placeholder={placeholder}
              required={index < 3}
              type={type}
            />
          </label>
        ))}
        <label className="block min-w-0 text-sm font-medium text-slate-600" htmlFor={`basic-select${suffix}`}>
          Sélection
          <select className={inputClass} defaultValue="" id={`basic-select${suffix}`} name={`basic-select${suffix}`}>
            <option disabled value="">Choisir une option</option>
            <option value="option-1">Option 1</option>
            <option value="option-2">Option 2</option>
            <option value="option-3">Option 3</option>
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button
            className="min-h-10 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            onClick={() => {
              const invalidField = fieldsRef.current.querySelector(":invalid");
              if (invalidField) {
                invalidField.reportValidity();
                setMessage("Vérifiez les champs obligatoires.");
                return;
              }
              setMessage("Validation locale réussie. Aucune donnée n’a été envoyée ni enregistrée.");
            }}
            type="button"
          >
            Tester les champs
          </button>
          <button
            className="min-h-10 rounded-md border border-slate-200 px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
            onClick={() => {
              fieldsRef.current.querySelectorAll("input, select").forEach((field) => {
                field.value = "";
              });
              setMessage("");
            }}
            type="button"
          >
            Effacer
          </button>
          <p aria-live="polite" className="text-xs text-emerald-700 sm:basis-full">{message}</p>
        </div>
      </div>
    </section>
  );
}

function ChoiceCard({ title, labels, type, outline = false }) {
  const groupName = `${type}-${outline ? "outline" : "default"}`;
  return (
    <fieldset className="min-w-0 rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <legend className="px-1 text-[15px] font-semibold text-slate-700">{title}</legend>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-4">
        {labels.map((label, index) => (
          <label key={label} className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              className={`size-4 shrink-0 accent-violet-700 ${type === "radio" ? "rounded-full" : "rounded"} ${outline ? "outline outline-1 outline-violet-700 outline-offset-1" : ""}`}
              defaultChecked={type === "radio" && index === 0}
              name={groupName}
              type={type}
              value={label.toLowerCase()}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function LegacyFormLayoutCard({ title, horizontal = false, separated = false }) {
  const [message, setMessage] = useState("");
  const fields = [
    ["full-name", "Nom complet", "Saisir le nom complet", "text"],
    ["email-address", "Adresse e-mail", "nom@exemple.fr", "email"],
    ["contact-number", "Téléphone", "Saisir un numéro", "tel"],
    ["username", "Nom d’utilisateur", "Choisir un nom", "text"],
  ];

  return (
    <section className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-[15px] font-semibold text-slate-700">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">Exemple de présentation uniquement, sans envoi ni enregistrement.</p>
      </header>
      <div className="p-5">
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          {fields.map(([key, label, placeholder, type], index) => (
            <label key={key} htmlFor={`${title}-${key}`} className={`block min-w-0 text-sm font-medium text-slate-600 ${separated && index === 2 ? "border-t border-slate-200 pt-4 sm:col-span-2" : ""} ${horizontal ? "sm:grid sm:grid-cols-[minmax(6rem,0.7fr)_minmax(0,1.3fr)] sm:items-center sm:gap-3" : ""}`}>
              {label}
              <input id={`${title}-${key}`} type={type} placeholder={placeholder} className={`mt-1.5 min-h-11 w-full min-w-0 rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100 ${horizontal ? "sm:mt-0" : ""}`} />
              {!horizontal ? <span className="mt-1 block text-xs font-normal text-slate-500">Saisissez votre {label.toLocaleLowerCase()}.</span> : null}
            </label>
          ))}
        </div>
        <fieldset className="mt-5 border-t border-slate-100 pt-4">
          <legend className="text-sm font-medium text-slate-600">Préférences de communication</legend>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
            {["E-mail", "Téléphone", "Courrier"].map((label) => (
              <label key={label} className="inline-flex min-h-8 items-center gap-2 text-sm text-slate-600">
                <input className="size-4 accent-violet-700" type="checkbox" />{label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={() => setMessage("Validation locale réussie. Rien n’a été transmis ni enregistré.")} className="min-h-10 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Tester localement</button>
          <button type="button" onClick={() => setMessage("Aucune donnée n’a été enregistrée.")} className="min-h-10 rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Annuler</button>
          <p aria-live="polite" className="min-h-5 text-xs text-emerald-700">{message}</p>
        </div>
      </div>
    </section>
  );
}

export function BasicFormsPage() {
  return (
    <div className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Formulaires / Éléments</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Formulaires de base</h1>
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Démonstration d’interface uniquement : les champs restent dans le navigateur. Rien n’est transmis ni enregistré. Le champ de carte bancaire de la référence Gull est volontairement omis.
      </aside>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <InputCard />
        <InputCard rounded />
      </div>

      <section aria-labelledby="switches-title" className="rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
          <h2 id="switches-title" className="text-[15px] font-semibold text-slate-700">Interrupteurs</h2>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-4">
          {switchLabels.map((label) => (
            <label key={label} className="inline-flex min-h-9 cursor-pointer items-center gap-3 text-sm text-slate-600">
              <span>{label}</span>
              <input
                className="relative h-5 w-9 cursor-pointer appearance-none rounded-full bg-slate-300 before:absolute before:left-0.5 before:top-0.5 before:size-4 before:rounded-full before:bg-white before:shadow before:transition-transform checked:bg-violet-700 checked:before:translate-x-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
                role="switch"
                type="checkbox"
              />
            </label>
          ))}
        </div>
      </section>

      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
        <ChoiceCard title="Cases à cocher" labels={checkboxLabels} type="checkbox" />
        <ChoiceCard title="Cases à cocher contour" labels={checkboxLabels} outline type="checkbox" />
        <ChoiceCard title="Boutons radio" labels={radioLabels} type="radio" />
        <ChoiceCard title="Boutons radio contour" labels={radioLabels} outline type="radio" />
      </div>

      <section aria-labelledby="gull-default-layouts" className="space-y-5">
        <div>
          <h2 id="gull-default-layouts" className="text-lg font-semibold text-slate-700">Autres dispositions Gull</h2>
          <p className="mt-1 text-sm text-slate-500">Exemples de formulaires verticaux, horizontaux et avec séparateur.</p>
        </div>
        <div className="grid min-w-0 gap-5 xl:grid-cols-2">
          <LegacyFormLayoutCard title="Disposition simple" />
          <LegacyFormLayoutCard title="Disposition horizontale" horizontal />
          <LegacyFormLayoutCard title="Disposition avec séparateur" separated />
        </div>
      </section>

      <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">
        LIBRARY · Structure Gull adaptée ; aucun traitement métier de formulaire n’est défini.
      </footer>
    </div>
  );
}
