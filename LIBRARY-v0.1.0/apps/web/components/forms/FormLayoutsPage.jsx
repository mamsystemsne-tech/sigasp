"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const inputClass = "min-h-11 w-full min-w-0 rounded-md border border-slate-200 bg-white px-3.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-100";
const buttonClass = "min-h-10 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700";

function LocalDemoAction({ className = "" }) {
  const [message, setMessage] = useState("");

  return (
    <div className={`flex flex-wrap items-center gap-3 ${className}`}>
      <button
        className={buttonClass}
        onClick={() => setMessage("Exemple validé localement. Aucune donnée n’a été envoyée ni enregistrée.")}
        type="button"
      >
        Tester localement
      </button>
      <p aria-live="polite" className="text-xs text-emerald-700">{message}</p>
    </div>
  );
}

function LabeledField({ id, label, type = "text", placeholder }) {
  return (
    <label className="block min-w-0 text-sm font-medium text-slate-600" htmlFor={id}>
      {label}
      <input className={`${inputClass} mt-1.5`} id={id} placeholder={placeholder} type={type} />
    </label>
  );
}

function LayoutCard({ title, description, children }) {
  return (
    <section className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-[15px] font-semibold text-slate-700">{title}</h2>
        {description && <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function HorizontalLayout() {
  return (
    <LayoutCard title="Disposition horizontale" description="Les champs sont alignés sur une même ligne.">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
        <LabeledField id="horizontal-username" label="Nom d’utilisateur (exemple)" placeholder="Saisir un nom d’utilisateur" />
        <LabeledField id="horizontal-extra" label="Champ supplémentaire" placeholder="Exemple" />
        <LocalDemoAction />
      </div>
    </LayoutCard>
  );
}

function VerticalLayout() {
  return (
    <LayoutCard title="Disposition verticale" description="Les champs sont empilés verticalement.">
      <div className="flex max-w-xl flex-col gap-4">
        <LabeledField id="vertical-username" label="Nom d’utilisateur (exemple)" placeholder="Saisir un nom d’utilisateur" />
        <LabeledField id="vertical-extra" label="Champ supplémentaire" placeholder="Exemple" />
        <LocalDemoAction />
      </div>
    </LayoutCard>
  );
}

function LeftLabelLayout() {
  return (
    <LayoutCard title="Libellés alignés à gauche" description="Les libellés sont disposés à gauche de leurs champs.">
      <div className="grid gap-5">
        <div className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center">
          <label className="text-sm font-medium text-slate-600" htmlFor="left-email">E-mail</label>
          <input className={inputClass} id="left-email" placeholder="nom@exemple.fr" type="email" />
        </div>
        <div className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center">
          <label className="text-sm font-medium text-slate-600" htmlFor="left-extra">Champ supplémentaire</label>
          <input className={inputClass} id="left-extra" placeholder="Exemple" type="text" />
        </div>
        <fieldset className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)]">
          <legend className="text-sm font-medium text-slate-600">Radios</legend>
          <div className="grid gap-3">
            {["Première option", "Deuxième option", "Troisième option désactivée"].map((label, index) => (
              <label key={label} className="inline-flex min-h-7 items-center gap-2 text-sm text-slate-600">
                <input className="size-4 accent-violet-700" defaultChecked={index === 0} disabled={index === 2} name="layout-radio" type="radio" value={index} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center">
          <span aria-hidden="true" className="text-sm font-medium text-slate-600">Case à cocher</span>
          <label className="inline-flex min-h-7 items-center gap-2 text-sm text-slate-600">
            <input className="size-4 accent-violet-700" type="checkbox" />
            Exemple de case à cocher
          </label>
        </div>
        <div className="sm:pl-[8rem]">
          <LocalDemoAction />
        </div>
      </div>
    </LayoutCard>
  );
}

function DropdownLayout() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <LayoutCard title="Formulaire dans un panneau déroulant" description="Un groupe de champs dans un panneau dépliable.">
      <div className="max-w-md">
        <button
          aria-expanded={isOpen}
          className={`${buttonClass} inline-flex items-center gap-2`}
          onClick={() => setIsOpen((open) => !open)}
          type="button"
        >
          Afficher le formulaire d’exemple
          <ChevronDown aria-hidden="true" className={`transition-transform ${isOpen ? "rotate-180" : ""}`} size={16} />
        </button>
        {isOpen && (
          <div className="mt-3 rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-700">Exemple de formulaire</h3>
            <p className="mt-1 text-sm text-slate-500">Démonstration visuelle uniquement ; ce panneau ne connecte aucun compte.</p>
            <div className="mt-4 grid gap-4">
              <LabeledField id="dropdown-username" label="Nom d’utilisateur (exemple)" placeholder="Saisir un nom d’utilisateur" />
              <LabeledField id="dropdown-extra" label="Champ supplémentaire" placeholder="Exemple" />
              <LocalDemoAction />
            </div>
          </div>
        )}
      </div>
    </LayoutCard>
  );
}

const twoColumnFields = [
  ["two-full-name", "Nom complet", "Saisir le nom complet"],
  ["two-contact", "Téléphone", "Saisir le numéro de téléphone"],
  ["two-address", "Adresse", "Saisir l’adresse"],
  ["two-postcode", "Code postal", "Saisir le code postal"],
];

const threeColumnFields = [
  ["three-full-name", "Nom complet", "Saisir le nom complet"],
  ["three-email", "E-mail", "Saisir l’adresse e-mail", "email"],
  ["three-username", "Nom d’utilisateur", "Saisir le nom d’utilisateur"],
  ["three-contact", "Téléphone", "Saisir le numéro de téléphone"],
  ["three-fax", "Fax", "Saisir le numéro de fax"],
  ["three-address", "Adresse", "Saisir l’adresse"],
  ["three-postcode", "Code postal", "Saisir le code postal"],
];

function MultiColumnForm({ title, columns, fields, horizontal = false, showGroup = true }) {
  const [message, setMessage] = useState("");

  return (
    <LayoutCard title={title} description={`Exemple Gull à ${columns} colonnes, adapté aux écrans étroits.`}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setMessage("Exemple validé localement. Aucune donnée n’a été envoyée ni enregistrée.");
        }}
        onReset={() => setMessage("Champs réinitialisés.")}
      >
        <div className={`grid gap-x-5 gap-y-4 ${columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
          {fields.map(([id, label, placeholder, type = "text"]) => (
            <div key={id} className={horizontal ? "grid min-w-0 gap-1.5 sm:grid-cols-[minmax(5.5rem,0.65fr)_minmax(0,1fr)] sm:items-center" : "min-w-0"}>
              <label className="text-sm font-medium text-slate-600" htmlFor={id}>{label}</label>
              <input
                className={`${inputClass} ${horizontal ? "" : "mt-1.5"}`}
                id={id}
                name={id}
                placeholder={placeholder}
                type={type}
              />
              <p className={horizontal ? "sm:col-start-2 -mt-1 text-xs text-slate-500" : "mt-1.5 text-xs text-slate-500"}>Exemple de {label.toLocaleLowerCase()}.</p>
            </div>
          ))}
          {showGroup && (
            <fieldset className="min-w-0">
              <legend className="text-sm font-medium text-slate-600">Groupe utilisateur</legend>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                {["Commercial", "Client"].map((label, index) => (
                  <label key={label} className="inline-flex min-h-7 items-center gap-2 text-sm text-slate-600">
                    <input className="size-4 accent-violet-700" defaultChecked={index === 0} name={`${columns}-user-group`} type="radio" value={label} />
                    {label}
                  </label>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">Choisissez un groupe pour cet exemple.</p>
            </fieldset>
          )}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <button className={buttonClass} type="submit">Enregistrer l’exemple</button>
          <button className="min-h-10 rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700" type="reset">Effacer</button>
          {columns === 2 && !horizontal ? <button className="min-h-10 rounded-md border border-rose-200 px-4 text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700" onClick={() => setMessage("La suppression est désactivée dans cette démonstration locale.")} type="button">Supprimer</button> : null}
          <p aria-live="polite" className="min-h-5 text-xs text-emerald-700">{message}</p>
        </div>
      </form>
    </LayoutCard>
  );
}

const actionBarVariants = [
  ["default", "Barre d’action standard"],
  ["none", "Sans barre décorée"],
  ["right", "Actions alignées à droite"],
  ["solid", "Pied de formulaire coloré"],
  ["multiple", "Actions multiples"],
  ["top-bottom", "Actions en haut et en bas"],
];

function ActionBarDemo({ variant, title }) {
  const [message, setMessage] = useState("");
  const actions = (
    <div className={`flex flex-wrap gap-2 ${variant === "right" ? "justify-end" : ""}`}>
      <button type="button" onClick={() => setMessage("Action locale simulée. Rien n’a été envoyé.")} className={buttonClass}>Valider</button>
      <button type="button" onClick={() => setMessage("Aucun changement n’a été enregistré.")} className="min-h-10 rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Annuler</button>
      {variant === "default" || variant === "multiple" ? <button type="button" onClick={() => setMessage("La suppression est désactivée dans cette démonstration.")} className="min-h-10 rounded-md border border-rose-200 px-4 text-sm font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700">Supprimer</button> : null}
      {variant === "multiple" ? <button type="button" onClick={() => setMessage("Brouillon conservé uniquement dans cette page.")} className="min-h-10 rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Brouillon</button> : null}
    </div>
  );

  return (
    <section className="min-w-0 overflow-hidden rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <header className="border-b border-slate-100 px-5 py-4"><h3 className="text-[15px] font-semibold text-slate-700">{title}</h3></header>
      {variant === "top-bottom" ? <div className="border-b border-slate-100 p-4">{actions}</div> : null}
      <div className="grid gap-4 p-5 sm:grid-cols-2">
        <LabeledField id={`action-${variant}-name`} label="Nom complet (exemple)" placeholder="Saisir un nom" />
        <LabeledField id={`action-${variant}-email`} label="Adresse e-mail (exemple)" type="email" placeholder="nom@exemple.fr" />
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-medium text-slate-600">Communication</legend>
          <div className="mt-2 flex flex-wrap gap-4">{["E-mail", "SMS", "Téléphone"].map((label) => <label key={label} className="inline-flex min-h-7 items-center gap-2 text-sm text-slate-600"><input className="size-4 accent-violet-700" type="checkbox" />{label}</label>)}</div>
        </fieldset>
      </div>
      {variant !== "top-bottom" ? <footer className={`border-t border-slate-100 p-4 ${variant === "solid" ? "bg-slate-100" : "bg-transparent"}`}>{actions}</footer> : <div className="border-t border-slate-100 p-4">{actions}</div>}
      <p aria-live="polite" className="min-h-8 px-5 pb-3 text-xs text-emerald-700">{message}</p>
    </section>
  );
}

export function FormLayoutsPage() {
  return (
    <div className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Formulaires / Éléments</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Dispositions de formulaires</h1>
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Démonstration d’interface uniquement : n’entrez aucune donnée sensible. Les champs restent dans le navigateur et les boutons ne transmettent ni n’enregistrent de données.
      </aside>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <HorizontalLayout />
        <VerticalLayout />
        <LeftLabelLayout />
        <DropdownLayout />
      </div>

      <section aria-labelledby="multi-column-heading" className="space-y-5">
        <div>
          <h2 id="multi-column-heading" className="text-lg font-semibold text-slate-700">Formulaires à plusieurs colonnes</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">Variantes Gull deux et trois colonnes ; les champs se réorganisent selon la largeur disponible.</p>
        </div>
        <div className="grid min-w-0 gap-5">
          <MultiColumnForm title="Disposition sur deux colonnes" columns={2} fields={twoColumnFields} />
          <MultiColumnForm title="Disposition horizontale sur deux colonnes" columns={2} fields={twoColumnFields} horizontal />
          <MultiColumnForm title="Disposition sur trois colonnes" columns={3} fields={threeColumnFields} />
          <MultiColumnForm title="Disposition horizontale sur trois colonnes" columns={3} fields={threeColumnFields} horizontal />
        </div>
      </section>

      <section aria-labelledby="action-bars-heading" className="space-y-5">
        <div>
          <h2 id="action-bars-heading" className="text-lg font-semibold text-slate-700">Positionnement des actions</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500">Variantes Gull d’actions en pied de formulaire, alignées ou répétées en haut et en bas.</p>
        </div>
        <div className="grid min-w-0 gap-5 xl:grid-cols-2">
          {actionBarVariants.map(([variant, title]) => <ActionBarDemo key={variant} variant={variant} title={title} />)}
        </div>
      </section>

      <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">
        LIBRARY · Dispositions Gull adaptées ; aucune authentification ni soumission métier n’est connectée.
      </footer>
    </div>
  );
}
