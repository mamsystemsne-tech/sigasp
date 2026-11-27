"use client";

import { useEffect, useState } from "react";
import { Check, ClipboardList, Pencil, Plus, Trash2, X } from "lucide-react";

const priorities = [
  ["BLOCKER", "Bloquante"], ["HIGH", "Haute"], ["NORMAL", "Normale"], ["LOW", "Basse"],
];
const statuses = [
  ["OPEN", "Ouverte"], ["ON_HOLD", "En attente"], ["RESOLVED", "Résolue"],
  ["DUPLICATE", "Doublon"], ["INVALID", "Invalide"], ["WONT_FIX", "Ne sera pas corrigée"], ["CLOSED", "Fermée"],
];
const columns = ["Référence", "Description de la tâche", "Priorité", "Dernière mise à jour", "Statut", "Responsable", "Actions"];

function dateLabel(value) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function TaskListPage() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [description, setDescription] = useState("");
  const [newPriority, setNewPriority] = useState("NORMAL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [editDescription, setEditDescription] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let current = true;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    params.set("limit", String(pageSize));
    params.set("offset", String(page * pageSize));
    setError("");
    setLoading(true);
    fetch(`/api/tasks?${params}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Impossible de charger les tâches.");
        if (current) { setItems(result.items); setHasMore(result.hasMore); setTotal(result.total); }
      })
      .catch((cause) => { if (current) setError(cause.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [query, status, priority, page, pageSize, refreshKey]);

  async function submitTask(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description, priority: newPriority }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Impossible de créer la tâche.");
      setDescription("");
      const matches = (!query || result.description.toLocaleLowerCase().includes(query.toLocaleLowerCase())) && (!status || result.status === status) && (!priority || result.priority === priority);
      if (matches && page === 0) {
        setItems((current) => [result, ...current].slice(0, pageSize));
        setTotal((current) => current + 1);
        setHasMore((current) => current || total + 1 > pageSize);
      }
      else setRefreshKey((value) => value + 1);
      setMessage("Tâche créée.");
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateTask(id, patch) {
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Impossible de modifier la tâche.");
      setRefreshKey((value) => value + 1);
      setMessage("Tâche mise à jour.");
      return true;
    } catch (cause) {
      setError(cause.message);
      return false;
    }
  }

  async function saveDescription(event, id) {
    event.preventDefault();
    const descriptionValue = editDescription.trim();
    if (!descriptionValue) {
      setError("La description ne peut pas être vide.");
      return;
    }
    if (await updateTask(id, { description: descriptionValue })) setEditId(null);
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
      if (items.length === 1 && page > 0) setPage((value) => Math.max(0, value - 1));
      else setRefreshKey((value) => value + 1);
      setDeleteId(null);
      setMessage("Tâche supprimée.");
    } catch (cause) {
      setError(cause.message);
    }
  }

  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Applications / Tasks</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Task Manager — liste</h1>
      </header>

      <form onSubmit={submitTask} className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end">
        <div>
          <label htmlFor="task-description" className="mb-1 block text-sm font-medium text-slate-700">Nouvelle tâche</label>
          <input id="task-description" required maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} className="min-h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700" placeholder="Décrivez la tâche" />
        </div>
        <div>
          <label htmlFor="task-priority-new" className="mb-1 block text-sm font-medium text-slate-700">Priorité</label>
          <select id="task-priority-new" value={newPriority} onChange={(event) => setNewPriority(event.target.value)} className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">
            {priorities.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <button type="submit" disabled={saving} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:opacity-60"><Plus size={16} aria-hidden="true" />{saving ? "Création…" : "Créer la tâche"}</button>
      </form>

      <section aria-labelledby="task-list-title" className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><div className="flex items-center gap-3"><ClipboardList className="text-violet-700" aria-hidden="true" /><h2 id="task-list-title" className="text-lg font-semibold text-slate-900">Task Manager</h2></div><p className="text-xs text-slate-500">Tâches personnelles liées à votre compte</p></div>
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <div><label htmlFor="task-filter" className="mb-1 block text-xs font-medium text-slate-600">Filtrer les tâches</label><input id="task-filter" type="search" value={query} onChange={(event) => { setPage(0); setQuery(event.target.value); }} className="min-h-10 w-full rounded-md border border-slate-300 px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700" placeholder="Rechercher une description" /></div>
          <div><label htmlFor="task-status-filter" className="mb-1 block text-xs font-medium text-slate-600">Statut</label><select id="task-status-filter" value={status} onChange={(event) => { setPage(0); setStatus(event.target.value); }} className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><option value="">Tous les statuts</option>{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
          <div><label htmlFor="task-priority-filter" className="mb-1 block text-xs font-medium text-slate-600">Priorité</label><select id="task-priority-filter" value={priority} onChange={(event) => { setPage(0); setPriority(event.target.value); }} className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><option value="">Toutes les priorités</option>{priorities.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
          <div><label htmlFor="task-page-size" className="mb-1 block text-xs font-medium text-slate-600">Lignes par page</label><select id="task-page-size" value={pageSize} onChange={(event) => { setPage(0); setPageSize(Number(event.target.value)); }} className="min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">{[15, 25, 50, 75, 100].map((size) => <option key={size} value={size}>{size}</option>)}</select></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3"><p role="status" className="text-xs text-slate-500">Affichage de {total === 0 ? 0 : page * pageSize + 1} à {Math.min(page * pageSize + items.length, total)} sur {total} tâches</p><div className="flex items-center gap-3"><button type="button" disabled={page === 0 || loading} onClick={() => setPage((value) => Math.max(0, value - 1))} className="min-h-9 rounded border border-slate-300 px-3 text-xs font-medium text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 disabled:opacity-50">Précédent</button><span className="text-xs text-slate-500">Page {page + 1}</span><button type="button" disabled={!hasMore || loading} onClick={() => setPage((value) => value + 1)} className="min-h-9 rounded border border-slate-300 px-3 text-xs font-medium text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700 disabled:opacity-50">Suivant</button></div></div>
        {error && <p role="alert" className="mx-4 mt-4 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
        {message && <p role="status" className="sr-only">{message}</p>}
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Liste des tâches, défilement horizontal">
          <table className="w-full min-w-[64rem] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{columns.map((column) => <th key={column} scope="col" className="px-4 py-3">{column}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-slate-500">Chargement des tâches…</td></tr> : items.length === 0 ? <tr><td colSpan={columns.length} className="px-4 py-14 text-center text-sm leading-6 text-slate-500">{query || status || priority ? "Aucune tâche ne correspond aux filtres." : "Aucune tâche. Créez votre première tâche ci-dessus."}</td></tr> : items.map((item) => <tr key={item.id} className="border-t border-slate-100 align-middle">
                <td className="px-4 py-3 font-mono text-xs text-slate-500">#{item.id.slice(0, 8)}</td>
                <td className="max-w-md whitespace-normal px-4 py-3 font-medium text-slate-800">{editId === item.id ? <form onSubmit={(event) => saveDescription(event, item.id)} className="flex min-w-56 items-center gap-2"><label className="sr-only" htmlFor={`edit-task-${item.id}`}>Description de la tâche</label><input id={`edit-task-${item.id}`} autoFocus required maxLength={500} value={editDescription} onChange={(event) => setEditDescription(event.target.value)} className="min-h-9 min-w-0 flex-1 rounded border border-slate-300 px-2 text-sm font-normal focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700" /><button type="submit" aria-label="Enregistrer la description" className="grid size-9 shrink-0 place-items-center rounded text-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"><Check size={16} aria-hidden="true" /></button><button type="button" onClick={() => setEditId(null)} aria-label="Annuler la modification" className="grid size-9 shrink-0 place-items-center rounded text-slate-500 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-600"><X size={16} aria-hidden="true" /></button></form> : <div className="flex items-start justify-between gap-2"><span>{item.description}</span><button type="button" onClick={() => { setEditId(item.id); setEditDescription(item.description); setError(""); }} aria-label={`Modifier la description de ${item.description}`} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded px-2 text-xs font-medium text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><Pencil size={13} aria-hidden="true" />Modifier</button></div>}</td>
                <td className="px-4 py-3"><select aria-label={`Priorité pour ${item.description}`} value={item.priority} onChange={(event) => updateTask(item.id, { priority: event.target.value })} className="min-h-9 rounded-md border border-slate-300 bg-white px-2 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">{priorities.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-500">{dateLabel(item.updatedAt)}</td>
                <td className="px-4 py-3"><select aria-label={`Statut pour ${item.description}`} value={item.status} onChange={(event) => updateTask(item.id, { status: event.target.value })} className="min-h-9 rounded-md border border-slate-300 bg-white px-2 text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">{statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td>
                <td className="px-4 py-3 text-slate-600">Moi</td>
                <td className="px-4 py-3"><button type="button" onClick={() => deleteId === item.id ? deleteTask(item.id) : setDeleteId(item.id)} className="inline-flex min-h-9 items-center gap-1 rounded px-2 text-xs font-medium text-rose-700 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-700">{deleteId === item.id ? "Confirmer" : <><Trash2 size={14} aria-hidden="true" />Supprimer</>}</button>{deleteId === item.id && <button type="button" onClick={() => setDeleteId(null)} className="ml-1 min-h-9 rounded px-2 text-xs text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-500">Annuler</button>}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <p className="border-t border-slate-100 px-5 py-3 text-xs leading-5 text-slate-500">La liste est privée à votre compte. Les affectations d’équipe Gull restent hors périmètre tant qu’un modèle de membres et ses règles d’accès ne sont pas définis.</p>
      </section>
    </main>
  );
}
