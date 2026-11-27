"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";

const pageSize = 30;
const statuses = [
  { value: "", label: "Tous" },
  { value: "draft", label: "Brouillon" },
  { value: "pending", label: "En attente" },
  { value: "paid", label: "Payée" },
  { value: "void", label: "Annulée" },
];
const money = (value) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" }).format(Number(value));
const date = (value) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Les factures n’ont pas pu être chargées.");
  return data;
}

function InvoiceStatus({ status }) {
  const labels = { draft: "Brouillon", pending: "En attente", paid: "Payée", void: "Annulée" };
  const colors = { draft: "bg-slate-100 text-slate-700", pending: "bg-amber-100 text-amber-800", paid: "bg-emerald-100 text-emerald-800", void: "bg-rose-100 text-rose-800" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${colors[status] ?? colors.draft}`}>{labels[status] ?? "Brouillon"}</span>;
}

export { InvoiceStatus };

export function InvoiceListPage() {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const offset = useRef(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async ({ append = false, signal } = {}) => {
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setItems([]);
      setLoadingMore(false);
      offset.current = 0;
    }
    setError("");
    const params = new URLSearchParams({ limit: String(pageSize), offset: append ? String(offset.current) : "0" });
    if (status) params.set("status", status);
    if (query) params.set("q", query);
    try {
      const result = await readResponse(await fetch(`/api/invoices?${params}`, { cache: "no-store", signal }));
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

  return <main className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm font-medium text-[#665c70]">Gestion financière</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Factures</h1></div>
      <Link href="/invoice/new" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#663399] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#54277e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#663399]"><Plus size={17} aria-hidden="true" /> Nouvelle facture</Link>
    </div>
    <section aria-label="Filtres des factures" className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
      <label className="flex min-h-11 min-w-0 items-center gap-2 rounded-lg border border-slate-300 px-3 sm:w-80">
        <Search size={17} className="shrink-0 text-slate-500" aria-hidden="true" />
        <span className="sr-only">Rechercher une facture</span>
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Numéro ou client" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-700">Statut
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-3">
          {statuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
    </section>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
    <section aria-label="Liste des factures" className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {loading ? <p role="status" className="p-6 text-sm text-slate-600">Chargement des factures…</p>
        : !error && items.length === 0 ? <p className="p-8 text-center text-sm text-slate-600">Aucune facture ne correspond à ces filtres.</p>
          : items.length > 0 && <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Factures, défilement horizontal">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-600"><tr>
                <th scope="col" className="px-5 py-3">Facture</th><th scope="col" className="px-5 py-3">Client</th><th scope="col" className="px-5 py-3">Date</th><th scope="col" className="px-5 py-3">Montant</th><th scope="col" className="px-5 py-3">Statut</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">{items.map((invoice) => <tr key={invoice.id} className="hover:bg-slate-50">
                <td className="px-5 py-4"><Link href={`/invoice/${invoice.id}`} className="font-semibold text-[#663399] underline-offset-2 hover:underline">{invoice.number}</Link></td>
                <td className="px-5 py-4">{invoice.client}</td><td className="whitespace-nowrap px-5 py-4">{date(invoice.issuedOn)}</td><td className="whitespace-nowrap px-5 py-4">{money(invoice.amount)}</td><td className="px-5 py-4"><InvoiceStatus status={invoice.status} /></td>
              </tr>)}</tbody>
            </table>
          </div>}
      {hasMore && !loading && <div className="border-t border-slate-200 p-4 text-center"><button type="button" disabled={loadingMore} onClick={() => load({ append: true })} className="min-h-11 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">{loadingMore ? "Chargement…" : "Afficher plus"}</button></div>}
    </section>
  </main>;
}
