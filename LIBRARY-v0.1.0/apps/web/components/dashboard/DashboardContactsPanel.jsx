"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Users } from "lucide-react";

const statusLabels = { online: "En ligne", offline: "Hors ligne", away: "Absent" };

export function DashboardContactsPanel({ initialContacts }) {
  const [query, setQuery] = useState("");
  const [contacts, setContacts] = useState(initialContacts);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (!normalizedQuery) {
      setContacts(initialContacts);
      setError("");
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ q: normalizedQuery, limit: "6" });
        const response = await fetch(`/api/contacts?${params}`, { cache: "no-store", signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Les contacts n’ont pas pu être chargés.");
        setContacts(result.items);
      } catch (reason) {
        if (reason.name !== "AbortError") setError(reason.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, initialContacts]);

  return <section aria-labelledby="dashboard-contacts-heading">
    <label className="flex min-h-11 items-center gap-2 rounded-md border border-slate-200 px-3">
      <Search size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
      <span className="sr-only">Rechercher parmi vos contacts</span>
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Nom ou e-mail"
        className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
      />
    </label>

    <p className="mt-2 text-[11px] text-slate-400">Statut indiqué dans la fiche du contact.</p>
    {error && <p role="alert" className="mt-3 rounded-md bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    {loading && <p role="status" className="mt-3 text-sm text-slate-500">Recherche des contacts…</p>}

    {!loading && !error && contacts.length === 0
      ? <div className="flex min-h-36 flex-col items-center justify-center text-center">
        <Users size={25} className="text-slate-300" aria-hidden="true" />
        <p className="mt-3 text-sm text-slate-600">{query.trim() ? "Aucun contact correspondant." : "Aucun contact à afficher."}</p>
      </div>
      : <ul className="mt-4 space-y-3" aria-live="polite" aria-busy={loading}>
        {contacts.map((contact) => <li key={contact.id} className="flex min-w-0 items-center gap-3 rounded-md border border-slate-100 p-3">
          <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-50 text-sm font-semibold text-violet-700">
            {contact.name.trim().slice(0, 1).toLocaleUpperCase("fr-FR")}
          </span>
          <div className="min-w-0 flex-1">
            <Link href={`/contacts/${contact.id}`} className="block truncate text-sm font-medium text-slate-700 underline-offset-2 hover:text-violet-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
              {contact.name}
            </Link>
            {contact.email && <p className="break-all text-xs text-slate-500">{contact.email}</p>}
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-600">
            {statusLabels[contact.status] ?? "Hors ligne"}
          </span>
        </li>)}
      </ul>}
  </section>;
}
