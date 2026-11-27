"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";

// This index contains only real application destinations, never business records.
const destinations = [
  { title: "Tableau de bord", href: "/dashboard/v1", description: "Vue principale de l’espace de travail." },
  { title: "Calendrier", href: "/calendar", description: "Consulter les événements du calendrier." },
  { title: "Liste de tâches", href: "/todo", description: "Gérer les tâches enregistrées dans ce navigateur." },
  { title: "Gestion des tâches", href: "/tasks/board", description: "Vue structurée du gestionnaire de tâches." },
  { title: "Liste des tâches", href: "/tasks/list", description: "Consulter la liste des tâches." },
  { title: "Contacts", href: "/contacts", description: "Consulter les contacts du compte." },
  { title: "Boîte de réception", href: "/inbox", description: "Lire les messages reçus." },
  { title: "Messages", href: "/chat", description: "Ouvrir les conversations." },
  { title: "Factures", href: "/invoice", description: "Consulter les factures du compte." },
  { title: "Finance", href: "/finance", description: "Ouvrir l’espace finance." },
  { title: "Produits", href: "/products", description: "Consulter les produits disponibles." },
  { title: "Formulaires", href: "/forms/basic", description: "Accéder aux exemples de formulaires." },
  { title: "Galerie de tableaux", href: "/tables/styles", description: "Parcourir les variantes de tableaux." },
  { title: "Alertes", href: "/uikits/alerts", description: "Voir les composants d’alerte." },
  { title: "Icônes", href: "/icons", description: "Parcourir le catalogue d’icônes." },
  { title: "Widgets", href: "/widgets/app", description: "Ouvrir la vue de widgets applicatifs." },
  { title: "Listes de widgets", href: "/widgets/list", description: "Parcourir les listes de widgets." },
  { title: "Cartes de widgets", href: "/widgets/card", description: "Parcourir les cartes de widgets." },
  { title: "Profil", href: "/pages/profile", description: "Consulter le profil utilisateur." },
];

function normalize(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr-FR").trim();
}

export function SearchResultsPage() {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const needle = normalize(query);
    if (!needle) return [];
    return destinations.filter((item) => normalize(`${item.title} ${item.href} ${item.description}`).includes(needle));
  }, [query]);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-sm font-medium text-slate-500">Recherche / Destinations</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Résultats de recherche</h1>
      <section aria-labelledby="search-heading" className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 id="search-heading" className="text-lg font-semibold text-slate-900">Rechercher dans LIBRARY</h2>
        <label htmlFor="library-search" className="sr-only">Rechercher une page</label>
        <div className="mt-4 flex items-center gap-3 rounded-md border border-slate-300 px-3 py-2 focus-within:border-violet-600 focus-within:ring-2 focus-within:ring-violet-200">
          <Search size={18} className="shrink-0 text-slate-400" aria-hidden="true" />
          <input id="library-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ex. contacts, calendrier, factures" className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none" />
        </div>
        <p aria-live="polite" className="mt-5 text-sm text-slate-600">{query.trim() ? `${results.length} destination${results.length === 1 ? "" : "s"} trouvée${results.length === 1 ? "" : "s"}.` : "Saisissez un terme pour rechercher parmi les destinations de l’application."}</p>
        {query.trim() && results.length === 0 && <p className="mt-4 rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">Aucune destination ne correspond à cette recherche.</p>}
        {results.length > 0 && <ul className="mt-3 divide-y divide-slate-100">{results.map((item) => <li key={item.href} className="py-4"><h3 className="font-semibold text-violet-800"><Link href={item.href} className="rounded-sm hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">{item.title}</Link></h3><p className="mt-1 text-xs font-medium text-emerald-700">{item.href}</p><p className="mt-1 text-sm leading-6 text-slate-600">{item.description}</p></li>)}</ul>}
        <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">La recherche porte uniquement sur les noms, chemins et descriptions statiques des pages. Elle ne recherche pas dans les données métier.</p>
      </section>
    </main>
  );
}
