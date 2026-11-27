"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, ClipboardList, Pencil, Plus, Search, Trash2, Users, X } from "lucide-react";

const filters = [["ALL", "Toutes"], ["ACTIVE", "Actives"], ["CLOSED", "Clôturées"]];
const statuses = [
  ["OPEN", "Ouverte"], ["ON_HOLD", "En attente"], ["RESOLVED", "Résolue"],
  ["DUPLICATE", "Doublon"], ["INVALID", "Invalide"], ["WONT_FIX", "Ne sera pas corrigée"], ["CLOSED", "Fermée"],
];
const priorities = [["BLOCKER", "Bloquante"], ["HIGH", "Haute"], ["NORMAL", "Normale"], ["LOW", "Basse"]];
const dateRanges = [["TODAY", "Aujourd’hui"], ["YESTERDAY", "Hier"], ["THIS_WEEK", "Cette semaine"], ["THIS_MONTH", "Ce mois-ci"], ["THIS_YEAR", "Cette année"]];

function DisclosurePanel({ id, title, icon: Icon, children }) {
  const [expanded, setExpanded] = useState(true);
  return <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
    <h2><button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded((value) => !value)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-5 py-4 text-left text-base font-semibold text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"><span className="flex items-center gap-2">{Icon && <Icon size={17} aria-hidden="true" />}{title}</span><ChevronDown size={17} aria-hidden="true" className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} /></button></h2>
    <div id={id} hidden={!expanded} className="border-t border-slate-100 p-5">{children}</div>
  </section>;
}

function dateLabel(value) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(value));
}

export function TaskBoardPage() {
  const [filter, setFilter] = useState("ALL");
  const [priority, setPriority] = useState("");
  const [dateRange, setDateRange] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [editId, setEditId] = useState(null);
  const [editDescription, setEditDescription] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let current = true;
    const params = new URLSearchParams({ limit: "25", offset: String(page * 25) });
    if (query.trim()) params.set("q", query.trim());
    if (filter !== "ALL") params.set("scope", filter);
    if (priority) params.set("priority", priority);
    if (dateRange) params.set("dateRange", dateRange);
    setLoading(true);
    setError("");
    fetch(`/api/tasks?${params}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Impossible de charger les tâches.");
        if (current) { setItems(result.items); setHasMore(result.hasMore); }
      })
      .catch((cause) => { if (current) setError(cause.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [filter, priority, dateRange, query, page, refreshKey]);

  async function updateTask(id, patch) {
    setError("");
    try {
      const response = await fetch(`/api/tasks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Impossible de modifier la tâche.");
      setRefreshKey((value) => value + 1);
      return true;
    } catch (cause) {
      setError(cause.message);
      return false;
    }
  }

  async function saveDescription(event, id) {
    event.preventDefault();
    const description = editDescription.trim();
    if (!description) {
      setError("La description ne peut pas être vide.");
      return;
    }
    if (await updateTask(id, { description })) setEditId(null);
  }

  async function deleteTask(id) {
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Impossible de supprimer la tâche.");
      }
      setItems((current) => current.filter((item) => item.id !== id));
      setDeleteId(null);
      setMessage("Tâche supprimée.");
      if (items.length === 1 && page > 0) setPage((value) => Math.max(0, value - 1));
      else setRefreshKey((value) => value + 1);
    } catch (cause) {
      setError(cause.message);
    }
  }

  return (
    <main className="min-w-0 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div><p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Applications / Tasks</p><h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Task Manager</h1></div>
        <Link href="/tasks/list" className="inline-flex min-h-10 items-center gap-2 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"><Plus size={16} aria-hidden="true" />Créer une tâche</Link>
      </header>

      <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(14rem,0.8fr)_minmax(0,2fr)]">
        <aside className="space-y-5">
          <DisclosurePanel id="task-search-panel" title="Rechercher" icon={Search}>
            <label htmlFor="task-board-search" className="mb-1 block text-xs font-medium text-slate-600">Description</label>
            <input id="task-board-search" type="search" maxLength={100} value={query} onChange={(event) => { setPage(0); setQuery(event.target.value); }} placeholder="Rechercher une tâche" className="min-h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700" />
          </DisclosurePanel>
          <DisclosurePanel id="task-filters-panel" title="Tâches">
            <ul className="space-y-1">{filters.map(([value, label]) => <li key={value}><button type="button" aria-pressed={filter === value} onClick={() => { setPage(0); setFilter(value); }} className={`w-full rounded-md px-3 py-2 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 ${filter === value ? "bg-violet-50 font-semibold text-violet-800" : "text-slate-600 hover:bg-slate-50"}`}>{label}</button></li>)}</ul>
          </DisclosurePanel>
          <DisclosurePanel id="task-priority-panel" title="Priorité">
            <label htmlFor="board-priority-filter" className="mb-1 block text-xs font-medium text-slate-600">Filtrer par priorité</label>
            <select id="board-priority-filter" value={priority} onChange={(event) => { setPage(0); setPriority(event.target.value); }} className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><option value="">Toutes les priorités</option>{priorities.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </DisclosurePanel>
          <DisclosurePanel id="task-date-panel" title="Date">
            <label htmlFor="board-date-filter" className="mb-1 block text-xs font-medium text-slate-600">Filtrer par date de mise à jour (UTC)</label>
            <select id="board-date-filter" value={dateRange} onChange={(event) => { setPage(0); setDateRange(event.target.value); }} className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><option value="">Toutes les dates</option>{dateRanges.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          </DisclosurePanel>
          <DisclosurePanel id="task-people-panel" title="Responsable" icon={Users}>
            <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">Cette vue affiche vos tâches personnelles. Aucun membre fictif n’est ajouté.</p>
          </DisclosurePanel>
          <Link href="/tasks/list" className="inline-flex min-h-10 items-center rounded-md border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Afficher la liste détaillée</Link>
        </aside>

        <section aria-labelledby="task-board-title" className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-center gap-3"><ClipboardList className="text-violet-700" aria-hidden="true" /><h2 id="task-board-title" className="text-lg font-semibold text-slate-900">Mes tâches</h2></div>
          {error && <p role="alert" className="mt-4 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
          {message && <p role="status" className="sr-only">{message}</p>}
          {loading ? <p role="status" className="mt-5 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-5 py-16 text-center text-sm text-slate-500">Chargement des tâches…</p> : items.length === 0 ? <div className="mt-5 flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-5 text-center"><ClipboardList size={30} className="text-slate-400" aria-hidden="true" /><p className="mt-3 font-medium text-slate-700">{query ? "Aucune tâche ne correspond à la recherche" : "Aucune tâche dans cette vue"}</p><p className="mt-1 max-w-md text-sm leading-6 text-slate-500">Créez une tâche dans la liste pour la retrouver ici.</p><Link href="/tasks/list" className="mt-4 inline-flex min-h-10 items-center rounded-md bg-violet-700 px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">Ouvrir la liste</Link></div> : <div className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2 2xl:grid-cols-3">{items.map((item) => <article key={item.id} className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3"><span className="font-mono text-[11px] text-slate-400">#{item.id.slice(0, 8)}</span><span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{dateLabel(item.updatedAt)}</span></div>
            {editId === item.id ? <form onSubmit={(event) => saveDescription(event, item.id)} className="mt-3 flex min-w-0 items-center gap-2"><label className="sr-only" htmlFor={`board-edit-task-${item.id}`}>Description de la tâche</label><input id={`board-edit-task-${item.id}`} autoFocus required maxLength={500} value={editDescription} onChange={(event) => setEditDescription(event.target.value)} className="min-h-9 min-w-0 flex-1 rounded border border-slate-300 px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700" /><button type="submit" aria-label="Enregistrer la description" className="grid size-9 shrink-0 place-items-center rounded text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"><Check size={16} aria-hidden="true" /></button><button type="button" onClick={() => setEditId(null)} aria-label="Annuler la modification" className="grid size-9 shrink-0 place-items-center rounded text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-600"><X size={16} aria-hidden="true" /></button></form> : <div className="mt-3 flex min-w-0 items-start justify-between gap-2"><h3 className="min-w-0 break-words text-sm font-semibold leading-6 text-slate-800">{item.description}</h3><button type="button" onClick={() => { setEditId(item.id); setEditDescription(item.description); setError(""); }} aria-label={`Modifier la description de ${item.description}`} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded px-2 text-xs font-medium text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><Pencil size={13} aria-hidden="true" />Modifier</button></div>}
            <div className="mt-4 grid gap-3 sm:grid-cols-2"><div><label htmlFor={`board-priority-${item.id}`} className="mb-1 block text-xs text-slate-500">Priorité</label><select id={`board-priority-${item.id}`} value={item.priority} onChange={(event) => updateTask(item.id, { priority: event.target.value })} className="min-h-9 w-full rounded border border-slate-300 bg-white px-2 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">{priorities.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div><div><label htmlFor={`board-status-${item.id}`} className="mb-1 block text-xs text-slate-500">Statut</label><select id={`board-status-${item.id}`} value={item.status} onChange={(event) => updateTask(item.id, { status: event.target.value })} className="min-h-9 w-full rounded border border-slate-300 bg-white px-2 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div></div>
            <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">{deleteId === item.id ? <div role="group" aria-label={`Confirmer la suppression de ${item.description}`} className="flex flex-wrap items-center justify-end gap-2"><span className="text-xs text-slate-600">Supprimer cette tâche ?</span><button type="button" onClick={() => deleteTask(item.id)} className="min-h-9 rounded bg-rose-700 px-3 text-xs font-semibold text-white hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700">Confirmer</button><button type="button" onClick={() => setDeleteId(null)} className="min-h-9 rounded border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Annuler</button></div> : <button type="button" onClick={() => setDeleteId(item.id)} aria-label={`Supprimer la tâche ${item.description}`} className="inline-flex min-h-9 items-center gap-1 rounded px-2 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><Trash2 size={14} aria-hidden="true" />Supprimer</button>}</div>
          </article>)}</div>}
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><button type="button" disabled={page === 0 || loading} onClick={() => setPage((value) => Math.max(0, value - 1))} className="min-h-9 rounded border border-slate-300 px-3 text-xs font-medium text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 disabled:opacity-50">Précédent</button><span className="text-xs text-slate-500">Page {page + 1}</span><button type="button" disabled={!hasMore || loading} onClick={() => setPage((value) => value + 1)} className="min-h-9 rounded border border-slate-300 px-3 text-xs font-medium text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 disabled:opacity-50">Suivant</button></div>
        </section>
      </div>
    </main>
  );
}
