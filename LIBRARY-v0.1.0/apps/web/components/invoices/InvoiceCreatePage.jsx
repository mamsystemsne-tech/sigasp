"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

const inputClass = "mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#663399]";
const fieldClass = "block min-w-0 text-sm font-medium text-slate-700";
const money = (value) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" }).format(value);

async function readResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "La facture n’a pas pu être créée.");
  return data;
}

export function InvoiceCreatePage() {
  const router = useRouter();
  const [lineItems, setLineItems] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [taxAmount, setTaxAmount] = useState("0");
  const subtotal = useMemo(() => lineItems.reduce((total, item) => total + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0), [lineItems]);

  function updateLine(index, key, value) {
    setLineItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const payload = {
      number: form.get("number"),
      client: form.get("client"),
      issuedOn: form.get("issuedOn"),
      status: form.get("status"),
      amount: lineItems.length ? undefined : Number(form.get("amount")),
      lineItems: lineItems.length ? lineItems.map((item) => ({
        description: item.description,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
      })) : undefined,
      taxAmount: Number(taxAmount || 0),
      billFromName: form.get("billFromName") || undefined,
      billFromEmail: form.get("billFromEmail") || undefined,
      billFromAddress: form.get("billFromAddress") || undefined,
      billFromPhone: form.get("billFromPhone") || undefined,
      billToEmail: form.get("billToEmail") || undefined,
      billToAddress: form.get("billToAddress") || undefined,
      billToPhone: form.get("billToPhone") || undefined,
    };
    try {
      const invoice = await readResponse(await fetch("/api/invoices", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      }));
      router.push(`/invoice/${invoice.id}`);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setSaving(false);
    }
  }

  return <main className="mx-auto max-w-5xl space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-sm font-medium text-[#665c70]">Factures</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Nouvelle facture</h1></div>
      <Link href="/invoice" className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Retour aux factures</Link>
    </div>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</p>}
    <form onSubmit={submit} aria-busy={saving} className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7" aria-labelledby="invoice-order-heading">
        <h2 id="invoice-order-heading" className="mb-5 text-lg font-semibold">Informations de la facture</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={fieldClass}>Numéro de facture<input name="number" required maxLength={64} className={inputClass} /></label>
          <label className={fieldClass}>Client<input name="client" required maxLength={255} className={inputClass} /></label>
          <label className={fieldClass}>Date d’émission<input name="issuedOn" type="date" required className={inputClass} /></label>
          <label className={fieldClass}>Statut<select name="status" defaultValue="draft" className={inputClass}><option value="draft">Brouillon</option><option value="pending">En attente</option><option value="paid">Payée</option><option value="void">Annulée</option></select></label>
        </div>
        <div className="mt-7 grid gap-5 border-t border-slate-200 pt-6 sm:grid-cols-2">
          <fieldset className="space-y-3"><legend className="mb-1 font-semibold">Émetteur</legend>
            <label className={fieldClass}>Nom de l’entreprise<input name="billFromName" maxLength={255} className={inputClass} /></label>
            <label className={fieldClass}>Adresse e-mail<input name="billFromEmail" type="email" maxLength={320} className={inputClass} /></label>
            <label className={fieldClass}>Téléphone<input name="billFromPhone" maxLength={40} className={inputClass} /></label>
            <label className={fieldClass}>Adresse<textarea name="billFromAddress" maxLength={4000} rows={3} className={inputClass} /></label>
          </fieldset>
          <fieldset className="space-y-3"><legend className="mb-1 font-semibold">Destinataire</legend>
            <label className={fieldClass}>Adresse e-mail<input name="billToEmail" type="email" maxLength={320} className={inputClass} /></label>
            <label className={fieldClass}>Téléphone<input name="billToPhone" maxLength={40} className={inputClass} /></label>
            <label className={fieldClass}>Adresse<textarea name="billToAddress" maxLength={4000} rows={3} className={inputClass} /></label>
          </fieldset>
        </div>
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7" aria-labelledby="invoice-lines-heading">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="invoice-lines-heading" className="text-lg font-semibold">Articles</h2><button type="button" onClick={() => setLineItems((current) => [...current, { description: "", quantity: "1", unitPrice: "0" }])} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"><Plus size={16} aria-hidden="true" /> Ajouter un article</button></div>
        {lineItems.length > 0 ? <div className="mt-4 space-y-3">{lineItems.map((item, index) => <div key={index} className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[minmax(0,1fr)_120px_150px_auto] sm:items-end">
          <label className={fieldClass}>Description<input value={item.description} onChange={(event) => updateLine(index, "description", event.target.value)} maxLength={255} required className={inputClass} /></label>
          <label className={fieldClass}>Quantité<input value={item.quantity} onChange={(event) => updateLine(index, "quantity", event.target.value)} type="number" min="0.0001" max="1000000" step="any" required className={inputClass} /></label>
          <label className={fieldClass}>Prix unitaire<input value={item.unitPrice} onChange={(event) => updateLine(index, "unitPrice", event.target.value)} type="number" min="0" step="0.01" required className={inputClass} /></label>
          <button type="button" onClick={() => setLineItems((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Supprimer l’article ${index + 1}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium text-rose-700 hover:bg-rose-50"><Trash2 size={16} aria-hidden="true" /> Supprimer</button>
        </div>)}</div> : <p className="mt-3 text-sm text-slate-600">Ajoutez des articles ou saisissez directement le montant total.</p>}
        <div className="ml-auto mt-6 grid max-w-sm gap-4 sm:grid-cols-2 sm:items-center">
          {lineItems.length ? <><p className="text-sm text-slate-600">Sous-total</p><p className="text-right font-medium">{money(subtotal)}</p><label className="text-sm font-medium text-slate-700">Taxe<input value={taxAmount} onChange={(event) => setTaxAmount(event.target.value)} type="number" min="0" step="0.01" className={inputClass} /></label><p className="text-right font-semibold">Total : {money(subtotal + Number(taxAmount || 0))}</p></>
            : <label className={`${fieldClass} sm:col-span-2`}>Montant total<input name="amount" type="number" min="0" step="0.01" required className={inputClass} /></label>}
        </div>
      </section>
      <div className="flex justify-end"><button type="submit" disabled={saving} className="min-h-11 rounded-lg bg-[#663399] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#54277e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#663399] disabled:cursor-wait disabled:opacity-60">{saving ? "Création…" : "Créer la facture"}</button></div>
    </form>
  </main>;
}
