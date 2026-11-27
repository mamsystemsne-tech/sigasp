"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { InvoiceStatus } from "./InvoiceListPage";

const money = (value) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" }).format(Number(value ?? 0));
const date = (value) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(value));
const inputClass = "min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm";

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "La facture n’a pas pu être chargée.");
  return data;
}

function Address({ title, name, email, address, phone }) {
  return <section><h2 className="mb-3 text-base font-semibold">{title}</h2><div className="space-y-2 text-sm text-slate-700">
    {name && <p className="font-semibold text-slate-900">{name}</p>}
    {email && <p>{email}</p>}
    {address && <p className="whitespace-pre-line">{address}</p>}
    {phone && <p>{phone}</p>}
    {!name && !email && !address && !phone && <p className="text-slate-500">Aucune coordonnée renseignée.</p>}
  </div></section>;
}

export function InvoiceDetailPage({ id }) {
  const [invoice, setInvoice] = useState(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/invoices/${encodeURIComponent(id)}`, { cache: "no-store", signal: controller.signal })
      .then(readResponse)
      .then((result) => {
        setInvoice(result);
        setStatus(result.status);
      })
      .catch((reason) => { if (reason.name !== "AbortError") setError(reason.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  async function updateStatus(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const updated = await readResponse(await fetch(`/api/invoices/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      }));
      setInvoice(updated);
      setNotice("Le statut de la facture a été mis à jour.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p role="status" className="p-6 text-sm text-slate-600">Chargement de la facture…</p>;
  if (error && !invoice) return <main><p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p><Link href="/invoice" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#663399]"><ArrowLeft size={16} aria-hidden="true" /> Retour aux factures</Link></main>;
  if (!invoice) return null;

  const lineItems = Array.isArray(invoice.lineItems) ? invoice.lineItems : [];
  return <main className="mx-auto max-w-5xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
      <Link href="/invoice" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#663399] hover:underline"><ArrowLeft size={16} aria-hidden="true" /> Toutes les factures</Link>
      <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#663399] px-4 py-2 text-sm font-semibold text-white hover:bg-[#54277e]"><Printer size={16} aria-hidden="true" /> Imprimer</button>
    </div>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
    <article id="print-area" className="space-y-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-8 print:border-0 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div><h1 className="text-2xl font-bold text-slate-900">Facture {invoice.number}</h1><p className="mt-2 text-sm text-slate-600">Émise le {date(invoice.issuedOn)}</p></div>
        <InvoiceStatus status={invoice.status} />
      </header>
      <div className="grid gap-8 sm:grid-cols-2">
        <Address title="Émetteur" name={invoice.billFromName} email={invoice.billFromEmail} address={invoice.billFromAddress} phone={invoice.billFromPhone} />
        <Address title="Client" name={invoice.client} email={invoice.billToEmail} address={invoice.billToAddress} phone={invoice.billToPhone} />
      </div>
      <section aria-label="Articles de la facture">
        {lineItems.length ? <div className="overflow-x-auto rounded-lg border border-slate-200" tabIndex={0} role="region" aria-label="Articles, défilement horizontal">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-700"><tr><th scope="col" className="px-3 py-3">#</th><th scope="col" className="px-3 py-3">Description</th><th scope="col" className="px-3 py-3">Prix unitaire</th><th scope="col" className="px-3 py-3">Quantité</th><th scope="col" className="px-3 py-3">Total</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{lineItems.map((item, index) => <tr key={`${item.description}-${index}`}><td className="px-3 py-3">{index + 1}</td><td className="px-3 py-3">{item.description}</td><td className="whitespace-nowrap px-3 py-3">{money(item.unitPrice)}</td><td className="px-3 py-3">{item.quantity}</td><td className="whitespace-nowrap px-3 py-3">{money(item.total)}</td></tr>)}</tbody>
          </table>
        </div> : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Aucun article détaillé pour cette facture.</p>}
      </section>
      <dl className="ml-auto grid max-w-sm grid-cols-2 gap-x-6 gap-y-3 text-right text-sm">
        <dt className="text-slate-600">Sous-total</dt><dd>{money(invoice.subtotal ?? invoice.amount)}</dd>
        <dt className="text-slate-600">Taxe</dt><dd>{money(invoice.taxAmount)}</dd>
        <dt className="border-t border-slate-200 pt-3 text-base font-bold text-slate-900">Total</dt><dd className="border-t border-slate-200 pt-3 text-base font-bold text-slate-900">{money(invoice.amount)}</dd>
      </dl>
    </article>
    <form onSubmit={updateStatus} className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-5 print:hidden">
      <label className="grid gap-1 text-sm font-medium text-slate-700">Modifier le statut
        <select value={status} onChange={(event) => setStatus(event.target.value)} className={inputClass}><option value="draft">Brouillon</option><option value="pending">En attente</option><option value="paid">Payée</option><option value="void">Annulée</option></select>
      </label>
      <button type="submit" disabled={saving || status === invoice.status} className="min-h-11 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{saving ? "Enregistrement…" : "Enregistrer"}</button>
    </form>
  </main>;
}
