"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Search, UserRound } from "lucide-react";
import { ContactStatus } from "@/components/contacts/ContactStatus";

const pageSize = 30;

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Les contacts n’ont pas pu être chargés.");
  return data;
}

export function ContactsGridPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const offset = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async ({ append = false, signal } = {}) => {
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setItems([]);
      offset.current = 0;
    }
    setError("");
    const params = new URLSearchParams({
      limit: String(pageSize),
      offset: append ? String(offset.current) : "0",
    });
    if (query) params.set("q", query);

    try {
      const result = await readResponse(await fetch(`/api/contacts?${params}`, { cache: "no-store", signal }));
      setItems((current) => append ? [...current, ...result.items] : result.items);
      offset.current = (append ? offset.current : 0) + result.items.length;
      setHasMore(result.hasMore);
    } catch (reason) {
      if (reason.name !== "AbortError") setError(reason.message);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    load({ signal: controller.signal });
    return () => controller.abort();
  }, [load]);

  return <main className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-[#665c70]">Gestion des contacts</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Grille des contacts</h1>
      </div>
      <Link href="/contacts" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#663399]">
        <ArrowLeft size={17} aria-hidden="true" /> Liste des contacts
      </Link>
    </div>

    <section aria-label="Recherche des contacts" className="rounded-xl border border-slate-200 bg-white p-4">
      <label className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-slate-300 px-3 sm:max-w-md">
        <Search size={17} className="shrink-0 text-slate-500" aria-hidden="true" />
        <span className="sr-only">Rechercher un contact par nom ou e-mail</span>
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un contact…" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </label>
    </section>

    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
    {loading ? <p role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Chargement des contacts…</p>
      : !error && items.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">Aucun contact ne correspond à cette recherche.</p>
        : <section aria-label="Grille des contacts" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((contact) => <article key={contact.id} className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start gap-4">
              <div aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#f0ebf5] text-lg font-bold text-[#665c70]">
                {contact.name.trim().charAt(0).toLocaleUpperCase("fr-FR")}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-lg font-bold text-slate-900">
                  <Link href={`/contacts/${contact.id}`} className="underline-offset-2 hover:text-[#663399] hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#663399]">{contact.name}</Link>
                </h2>
                <p className="mt-1 break-all text-sm text-slate-600">{contact.email || "Adresse e-mail non renseignée"}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <ContactStatus status={contact.status} />
              <Link href={`/contacts/${contact.id}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#663399] hover:bg-[#f0ebf5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#663399]">
                <UserRound size={16} aria-hidden="true" /> Voir le détail
              </Link>
            </div>
          </article>)}
        </section>}

    {hasMore && !loading && <div className="text-center">
      <button type="button" disabled={loadingMore} onClick={() => load({ append: true })} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">{loadingMore ? "Chargement…" : "Afficher plus"}</button>
    </div>}
  </main>;
}
