import { LocalFilePicker } from "@/components/forms/LocalFilePicker";
import { AtSign, DollarSign, Hash, Mail, Search, User } from "lucide-react";

export const metadata = { title: "Groupes de champs" };

const inputClass = "min-w-0 flex-1 border-0 bg-transparent px-3.5 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-violet-500";
const addonClass = "flex shrink-0 items-center border-slate-200 bg-slate-50 px-3 text-sm text-slate-600";
const sizeClasses = {
  small: { input: "min-h-9", addon: "min-h-9" },
  normal: { input: "min-h-11", addon: "min-h-11" },
  large: { input: "min-h-14 text-base", addon: "min-h-14" },
};

function InputGroup({ id, label, ariaLabel, prefix, suffix, type = "text", placeholder, describedBy, size = "normal" }) {
  const sizing = sizeClasses[size] ?? sizeClasses.normal;
  return (
    <div className="min-w-0">
      {label && <label className="mb-1.5 block text-sm font-medium text-slate-600" htmlFor={id}>{label}</label>}
      <div className="flex min-w-0 overflow-hidden rounded-md border border-slate-200 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
        {prefix && <span className={`${addonClass} ${sizing.addon} max-w-[55%] break-all`}>{prefix}</span>}
        <input
          aria-describedby={describedBy}
          aria-label={label || ariaLabel || placeholder}
          className={`${inputClass} ${sizing.input}`}
          id={id}
          placeholder={placeholder}
          type={type}
        />
        {suffix && <span className={`${addonClass} ${sizing.addon} border-l`}>{suffix}</span>}
      </div>
    </div>
  );
}

export default function InputGroupsPage() {
  return (
    <div className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Formulaires / Éléments</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Groupes de champs</h1>
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Exemples d’interface uniquement : les valeurs et fichiers restent dans votre navigateur. Aucun formulaire n’est envoyé et aucun fichier n’est téléversé.
      </aside>

      <section aria-labelledby="basic-example-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 id="basic-example-title" className="text-[15px] font-semibold text-slate-700">Exemple de base</h2>
        </div>
        <div className="grid min-w-0 gap-5 p-5">
          <InputGroup id="username" placeholder="Nom d’utilisateur" prefix="@" />
          <InputGroup id="recipient" placeholder="Nom d’utilisateur du destinataire" suffix="@example.com" />
          <InputGroup id="vanity-url" label="Votre URL personnalisée" prefix="https://example.com/users/" />
          <InputGroup id="amount" ariaLabel="Montant en dollars" prefix="$" suffix=".00" />
          <div className="min-w-0">
            <label className="mb-1.5 block text-sm font-medium text-slate-600" htmlFor="notes">Avec zone de texte</label>
            <div className="flex min-w-0 overflow-hidden rounded-md border border-slate-200 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100">
              <span aria-hidden="true" className={`${addonClass} items-start py-3`}>Notes</span>
              <textarea className={`${inputClass} min-h-24 resize-y py-3`} id="notes" name="notes" />
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="choice-addons-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div className="border-b border-slate-100 px-5 py-4"><h2 id="choice-addons-title" className="text-[15px] font-semibold text-slate-700">Cases à cocher et boutons radio</h2></div>
        <div className="grid min-w-0 gap-5 p-5 sm:grid-cols-2">
          <fieldset className="min-w-0"><legend className="mb-2 text-sm font-medium text-slate-600">Choix unique</legend><div className="flex min-h-11 min-w-0 items-center gap-3 overflow-hidden rounded-md border border-slate-200 bg-white px-3"><input className="size-4 shrink-0 accent-violet-700" id="choice-radio-one" name="choice-radio" type="radio" defaultChecked /><label className="min-w-0 flex-1 text-sm text-slate-600" htmlFor="choice-radio-one">Option de démonstration A</label><span aria-hidden="true" className={`${addonClass} -mr-3 min-h-11 border-l`}>Radio</span></div><div className="mt-2 flex min-h-11 min-w-0 items-center gap-3 overflow-hidden rounded-md border border-slate-200 bg-white px-3"><input className="size-4 shrink-0 accent-violet-700" id="choice-radio-two" name="choice-radio" type="radio" /><label className="min-w-0 flex-1 text-sm text-slate-600" htmlFor="choice-radio-two">Option de démonstration B</label></div></fieldset>
          <fieldset className="min-w-0"><legend className="mb-2 text-sm font-medium text-slate-600">Choix multiples</legend><label className="flex min-h-11 min-w-0 items-center gap-3 rounded-md border border-slate-200 px-3 text-sm text-slate-600"><input className="size-4 shrink-0 accent-violet-700" type="checkbox" />Inclure l’option A<span aria-hidden="true" className={`${addonClass} -mr-3 ml-auto min-h-11 border-l`}>Case</span></label><label className="mt-2 flex min-h-11 min-w-0 items-center gap-3 rounded-md border border-slate-200 px-3 text-sm text-slate-600"><input className="size-4 shrink-0 accent-violet-700" type="checkbox" />Inclure l’option B</label></fieldset>
        </div>
      </section>

      <section aria-labelledby="icon-addons-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div className="border-b border-slate-100 px-5 py-4"><h2 id="icon-addons-title" className="text-[15px] font-semibold text-slate-700">Groupes avec icônes</h2></div>
        <div className="grid min-w-0 gap-5 p-5 sm:grid-cols-2">
          <InputGroup id="icon-user" label="Identifiant" prefix={<User aria-hidden="true" size={16} />} placeholder="Votre identifiant" />
          <InputGroup id="icon-email" label="Adresse électronique" prefix={<Mail aria-hidden="true" size={16} />} placeholder="nom@exemple.fr" type="email" />
          <InputGroup id="icon-tag" label="Référence" prefix={<Hash aria-hidden="true" size={16} />} placeholder="Saisir une référence" />
          <InputGroup id="icon-domain" label="Adresse" suffix={<AtSign aria-hidden="true" size={16} />} placeholder="nom de compte" />
        </div>
      </section>

      <section aria-labelledby="button-addons-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div className="border-b border-slate-100 px-5 py-4"><h2 id="button-addons-title" className="text-[15px] font-semibold text-slate-700">Groupes avec boutons</h2></div>
        <div className="grid min-w-0 gap-5 p-5 sm:grid-cols-2">
          <div className="min-w-0"><label className="mb-1.5 block text-sm font-medium text-slate-600" htmlFor="button-search">Recherche illustrative</label><div className="flex min-w-0 overflow-hidden rounded-md border border-slate-200"><span aria-hidden="true" className="flex min-h-11 shrink-0 items-center bg-slate-100 px-3 text-sm text-slate-600">Filtre</span><input className={`${inputClass} min-h-11`} id="button-search" placeholder="Saisir un terme" /><button aria-label="Action de recherche non configurée" className="min-h-11 shrink-0 border-l border-slate-200 bg-violet-700 px-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60" disabled type="button"><Search aria-hidden="true" size={16} /></button></div><p className="mt-1.5 text-xs text-slate-500">Le bouton illustre le style Gull; aucune recherche métier n’est connectée.</p></div>
          <div className="min-w-0"><label className="mb-1.5 block text-sm font-medium text-slate-600" htmlFor="button-amount">Montant indicatif</label><div className="flex min-w-0 overflow-hidden rounded-md border border-slate-200"><span aria-hidden="true" className="flex min-h-11 shrink-0 items-center bg-slate-50 px-3 text-sm text-slate-600">USD</span><input className={`${inputClass} min-h-11`} id="button-amount" inputMode="decimal" placeholder="0,00" /><button aria-label="Unité monétaire indicative" className="min-h-11 shrink-0 border-l border-slate-200 bg-slate-100 px-3 text-slate-600" disabled type="button"><DollarSign aria-hidden="true" size={16} /></button></div></div>
          <div className="min-w-0 sm:col-span-2"><label className="mb-1.5 block text-sm font-medium text-slate-600" htmlFor="button-dropdown-value">Groupe avec menu</label><div className="flex min-w-0 flex-wrap overflow-visible rounded-md border border-slate-200 sm:flex-nowrap"><input className={`${inputClass} min-h-11 basis-40`} id="button-dropdown-value" placeholder="Valeur illustrative" /><details className="relative min-w-36 shrink-0"><summary className="flex min-h-11 cursor-pointer list-none items-center justify-center border-l border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Options</summary><ul className="absolute right-0 z-10 mt-1 min-w-40 rounded-md border border-slate-200 bg-white p-1 text-sm text-slate-700 shadow-lg"><li className="rounded px-3 py-2">Option de menu A</li><li className="rounded px-3 py-2">Option de menu B</li><li className="rounded px-3 py-2">Option de menu C</li></ul></details></div><p className="mt-1.5 text-xs text-slate-500">Menu de démonstration natif, utilisable au clavier; les options ne déclenchent aucune action.</p></div>
        </div>
      </section>

      <section aria-labelledby="sizes-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div className="border-b border-slate-100 px-5 py-4"><h2 id="sizes-title" className="text-[15px] font-semibold text-slate-700">Tailles des groupes</h2></div>
        <div className="grid min-w-0 gap-5 p-5 sm:grid-cols-3">
          <InputGroup id="size-small" label="Petit" size="small" prefix="@" placeholder="Petit" />
          <InputGroup id="size-normal" label="Standard" size="normal" prefix="@" placeholder="Standard" />
          <InputGroup id="size-large" label="Grand" size="large" prefix="@" placeholder="Grand" />
        </div>
      </section>

      <section aria-labelledby="input-icons-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div className="border-b border-slate-100 px-5 py-4"><h2 id="input-icons-title" className="text-[15px] font-semibold text-slate-700">Icônes dans les champs</h2></div>
        <div className="grid min-w-0 gap-5 p-5 sm:grid-cols-2">
          <div className="min-w-0"><label className="mb-1.5 block text-sm font-medium text-slate-600" htmlFor="search-field-icon">Recherche</label><div className="flex min-w-0 items-center overflow-hidden rounded-md border border-slate-200 px-3 focus-within:ring-2 focus-within:ring-violet-100"><Search aria-hidden="true" className="shrink-0 text-slate-400" size={16} /><input className={`${inputClass} min-h-11`} id="search-field-icon" placeholder="Saisir un terme" /></div></div>
          <div className="min-w-0"><label className="mb-1.5 block text-sm font-medium text-slate-600" htmlFor="email-field-icon">Adresse électronique</label><div className="flex min-w-0 items-center overflow-hidden rounded-md border border-slate-200 px-3 focus-within:ring-2 focus-within:ring-violet-100"><input className={`${inputClass} min-h-11`} id="email-field-icon" placeholder="nom@exemple.fr" type="email" /><Mail aria-hidden="true" className="shrink-0 text-slate-400" size={16} /></div></div>
        </div>
      </section>

      <section aria-labelledby="file-inputs-title" className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 id="file-inputs-title" className="text-[15px] font-semibold text-slate-700">Sélection de fichiers</h2>
        </div>
        <div className="grid min-w-0 gap-5 p-5">
          <LocalFilePicker id="local-file-before" prefix="Fichier" />
          <LocalFilePicker id="local-file-after" suffix="Sélection locale" />
        </div>
      </section>

      <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">
        LIBRARY · Groupes Gull adaptés ; aucun service d’envoi ou de stockage de fichiers n’est connecté.
      </footer>
    </div>
  );
}
