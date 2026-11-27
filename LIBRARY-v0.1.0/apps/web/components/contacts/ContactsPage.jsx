"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plus, Search, Users, X } from "lucide-react";
import { ContactStatus } from "@/components/contacts/ContactStatus";

const pageSize = 30;
const statuses = [
  { value: "", label: "Tous les statuts" },
  { value: "online", label: "En ligne" },
  { value: "offline", label: "Hors ligne" },
  { value: "away", label: "Absent" },
];
async function readResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Les contacts n’ont pas pu être chargés.");
  return data;
}

export function ContactsPage() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [newStatus, setNewStatus] = useState("offline");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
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
    if (status) params.set("status", status);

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
  }, [query, status]);

  useEffect(() => {
    const controller = new AbortController();
    load({ signal: controller.signal });
    return () => controller.abort();
  }, [load]);

  async function createContact(event) {
    event.preventDefault();
    setSaving(true);
    setFormError("");
    setNotice("");
    try {
      const created = await readResponse(await fetch("/api/contacts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, status: newStatus }),
      }));
      setName("");
      setEmail("");
      setNewStatus("offline");
      setShowForm(false);
      setNotice(`${created.name} a été ajouté à vos contacts.`);
      await load();
    } catch (reason) {
      setFormError(reason.message);
    } finally {
      setSaving(false);
    }
  }

  return <main className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-[#665c70]">Gestion des contacts</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Contacts</h1>
      </div>
      <button
        type="button"
        aria-expanded={showForm}
        aria-controls="contact-create-form"
        onClick={() => { setShowForm((visible) => !visible); setFormError(""); }}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#663399] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#54277e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#663399]"
      >
        {showForm ? <X size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
        {showForm ? "Fermer" : "Ajouter un contact"}
      </button>
      <Link href="/contacts/grid" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#663399]">
        <Users size={17} aria-hidden="true" /> Vue en grille
      </Link>
    </div>

    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}

    {showForm && <section id="contact-create-form" aria-labelledby="contact-form-title" className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 id="contact-form-title" className="text-lg font-bold text-slate-900">Nouveau contact</h2>
      <form onSubmit={createContact} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Nom
          <input autoFocus required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          E-mail <span className="font-normal text-slate-500">(facultatif)</span>
          <input type="email" maxLength={320} value={email} onChange={(event) => setEmail(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 px-3" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700 sm:max-w-xs">
          Statut
          <select value={newStatus} onChange={(event) => setNewStatus(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3">
            {statuses.filter((item) => item.value).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        {formError && <p role="alert" className="sm:col-span-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{formError}</p>}
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button type="submit" disabled={saving} className="min-h-11 rounded-lg bg-[#663399] px-4 py-2 text-sm font-semibold text-white hover:bg-[#54277e] disabled:opacity-60">{saving ? "Enregistrement…" : "Enregistrer le contact"}</button>
          <button type="button" onClick={() => { setShowForm(false); setFormError(""); }} className="min-h-11 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Annuler</button>
        </div>
      </form>
    </section>}

    <section aria-label="Filtres des contacts" className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <label className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-slate-300 px-3 sm:w-80">
        <Search size={17} className="shrink-0 text-slate-500" aria-hidden="true" />
        <span className="sr-only">Rechercher un contact</span>
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nom ou adresse e-mail" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        Statut
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3">
          {statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
    </section>

    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
    <section aria-label="Liste des contacts" className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {loading ? <p role="status" className="p-6 text-sm text-slate-600">Chargement des contacts…</p>
        : !error && items.length === 0 ? <p className="p-8 text-center text-sm text-slate-600">Aucun contact ne correspond à ces filtres.</p>
          : items.length > 0 && <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Contacts, défilement horizontal">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                <tr><th scope="col" className="px-5 py-3">Nom</th><th scope="col" className="px-5 py-3">E-mail</th><th scope="col" className="px-5 py-3">Statut</th><th scope="col" className="px-5 py-3">Ajouté le</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">{items.map((contact) => <tr key={contact.id} className="hover:bg-slate-50">
                <td className="px-5 py-4 font-semibold text-slate-900"><Link href={`/contacts/${contact.id}`} className="underline-offset-2 hover:text-[#663399] hover:underline">{contact.name}</Link></td>
                <td className="px-5 py-4">{contact.email || <span className="text-slate-400">Non renseigné</span>}</td>
                <td className="px-5 py-4"><ContactStatus status={contact.status} /></td>
                <td className="whitespace-nowrap px-5 py-4">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(contact.createdAt))}</td>
              </tr>)}</tbody>
            </table>
          </div>}
      {hasMore && !loading && <div className="border-t border-slate-200 p-4 text-center">
        <button type="button" disabled={loadingMore} onClick={() => load({ append: true })} className="min-h-11 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">{loadingMore ? "Chargement…" : "Afficher plus"}</button>
      </div>}
    </section>
  </main>;
}
