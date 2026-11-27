"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { countrySuggestions } from "../../lib/forms/country-suggestions.js";

const blockedWords = ["interdit", "réservé"];

function normalizeTag(tag) {
  return tag.trim().replace(/\s+/g, " ");
}

function TagEditor({ id, label, initialTags = [], caseSensitive = false, forbiddenWords = [], suggestions = [], placeholder = "Saisir puis appuyer sur Entrée" }) {
  const [tags, setTags] = useState(initialTags);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState("");

  function addTag(rawTag) {
    const nextTag = normalizeTag(rawTag);
    if (!nextTag) return;
    if (forbiddenWords.some((word) => word.localeCompare(nextTag, undefined, { sensitivity: "accent" }) === 0)) {
      setStatus("Ce tag n’est pas autorisé.");
      return;
    }
    const duplicate = tags.some((tag) => (
      caseSensitive ? tag === nextTag : tag.toLocaleLowerCase() === nextTag.toLocaleLowerCase()
    ));
    if (duplicate) {
      setStatus("Ce tag existe déjà.");
      return;
    }
    setTags((current) => [...current, nextTag]);
    setValue("");
    setStatus(`${nextTag} ajouté.`);
  }

  function removeTag(tagToRemove) {
    setTags((current) => current.filter((tag) => tag !== tagToRemove));
    setStatus(`${tagToRemove} supprimé.`);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(value);
    } else if (event.key === "Backspace" && !value && tags.length) {
      removeTag(tags[tags.length - 1]);
    }
  }

  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-medium text-slate-600">{label}</legend>
      <div
        className="flex min-h-12 min-w-0 flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white p-2 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100"
        role="group"
        aria-label={label}
      >
        {tags.map((tag) => (
          <span key={tag} className="inline-flex max-w-full items-center gap-1 rounded-full bg-violet-50 py-1 pl-3 pr-1.5 text-sm text-violet-800">
            <span className="min-w-0 break-all">{tag}</span>
            <button
              aria-label={`Supprimer le tag ${tag}`}
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-violet-700 hover:bg-violet-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"
              onClick={() => removeTag(tag)}
              type="button"
            >
              <X aria-hidden="true" size={14} />
            </button>
          </span>
        ))}
        <input
          aria-label={`Ajouter un tag : ${label}`}
          autoComplete="off"
          className="min-h-8 min-w-32 flex-1 bg-transparent px-2 text-sm text-slate-700 outline-none placeholder:text-slate-400"
          id={id}
          list={suggestions.length ? `${id}-suggestions` : undefined}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          type="text"
          value={value}
        />
      </div>
      {suggestions.length > 0 && (
        <datalist id={`${id}-suggestions`}>
          {suggestions.map((suggestion) => <option key={suggestion.value} value={suggestion.display} />)}
        </datalist>
      )}
      <p aria-live="polite" className="mt-1.5 min-h-5 text-xs text-slate-500">{status}</p>
    </fieldset>
  );
}

function TagCard({ title, children }) {
  return (
    <section className="min-w-0 rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-[15px] font-semibold text-slate-700">{title}</h2>
      </header>
      <div className="grid min-w-0 gap-6 p-5">{children}</div>
    </section>
  );
}

export function TagInputsPage() {
  return (
    <div className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Formulaires / Éléments</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Saisie de tags</h1>
      </header>

      <aside className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
        Démonstration locale : les tags ne sont pas enregistrés. Saisissez une valeur puis appuyez sur Entrée ou une virgule ; utilisez le bouton de chaque tag pour le supprimer.
      </aside>

      <TagCard title="Groupes de tags">
        <TagEditor id="tags-default" label="Tags" initialTags={["preexisting-tag"]} />
        <p className="text-sm leading-6 text-slate-500">
          Entrée ou virgule ajoute un tag. Les doublons sont refusés sans tenir compte de la casse.
        </p>
        <TagEditor id="tags-case-sensitive" label="Sensible à la casse" initialTags={["Australia", "Brazil", "USA"]} caseSensitive />
        <p className="text-sm leading-6 text-slate-500">
          Cette variante distingue les majuscules et minuscules.
        </p>
        <TagEditor id="tags-restricted" label="Mots interdits" forbiddenWords={blockedWords} />
        <p className="text-sm leading-6 text-slate-500">
          La variante démontre un refus local de mots réservés ; les règles de validation d’un produit devront être définies côté métier.
        </p>
      </TagCard>

      <TagCard title="Suggestions automatiques">
        <TagEditor
          id="tags-autocomplete"
          label="Pays"
          initialTags={[countrySuggestions.find(({ value }) => value === "BD").display]}
          placeholder="Saisir un nom de pays"
          suggestions={countrySuggestions}
        />
        <p className="text-sm leading-6 text-slate-500">
          Les 243 suggestions statiques du catalogue Gull sont disponibles sans requête réseau. Le service API Gull n’est pas connecté.
        </p>
      </TagCard>

      <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">
        LIBRARY · Saisie Gull adaptée sans plugin jQuery ni persistance métier.
      </footer>
    </div>
  );
}
