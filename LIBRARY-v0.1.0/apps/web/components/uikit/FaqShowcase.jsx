"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

const questions = [
  { title: "Question d’exemple 1", answer: "Le contenu de cette réponse est un exemple Gull. Une base de connaissances approuvée doit être définie avant publication." },
  { title: "Question d’exemple 2", answer: "Cette réponse illustre uniquement la présentation d’une entrée FAQ ; elle ne décrit aucune règle réelle de LIBRARY." },
  { title: "Question d’exemple 3", answer: "Ajoutez ici une réponse validée lorsque le contenu d’assistance et son responsable seront définis." },
];
const categories = ["Produit client", "Nom de marque", "Nouvelle marque", "Nouveau produit"];

export function FaqShowcase() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("fr");
    return questions.filter((question) => !normalized || `${question.title} ${question.answer}`.toLocaleLowerCase("fr").includes(normalized));
  }, [query]);
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">Aide / Questions fréquentes</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">FAQ</h1></header>
    <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="faq-intro">
      <h2 id="faq-intro" className="text-lg font-semibold text-slate-700">Rechercher dans l’aide</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">Les catégories et réponses sont des exemples de mise en page Gull, pas une documentation produit validée.</p>
      <label htmlFor="faq-search" className="sr-only">Rechercher une question</label>
      <div className="mt-4 flex min-h-11 items-center gap-3 rounded border border-slate-200 px-3 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-100"><Search size={17} aria-hidden="true" className="shrink-0 text-slate-400" /><input id="faq-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une question" className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400" /></div>
    </section>
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(220px,1fr)_minmax(0,2fr)]">
      <aside className="h-fit rounded-md border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="faq-categories"><h2 id="faq-categories" className="text-sm font-semibold text-slate-700">Catégories d’exemple</h2><ul className="mt-3 space-y-1">{categories.map((category) => <li key={category} className="rounded px-3 py-2 text-sm text-slate-600">{category}</li>)}</ul></aside>
      <section className="min-w-0 space-y-3" aria-label="Questions et réponses" aria-live="polite">
        {filtered.length ? filtered.map((item, index) => <details key={item.title} className="group rounded-md border border-slate-200 bg-white shadow-sm"><summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-sm font-semibold text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600 [&::-webkit-details-marker]:hidden"><span>{item.title}</span><span aria-hidden="true" className="text-lg text-violet-700 transition-transform group-open:rotate-45">+</span></summary><p className="border-t border-slate-100 px-4 py-4 text-sm leading-6 text-slate-600">{item.answer}</p></details>) : <p className="rounded-md border border-slate-200 bg-white p-5 text-sm text-slate-600" role="status">Aucune question ne correspond à « {query} ».</p>}
      </section>
    </div>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : faq.html · le contenu final nécessite une source éditoriale approuvée</p>
  </main>;
}
