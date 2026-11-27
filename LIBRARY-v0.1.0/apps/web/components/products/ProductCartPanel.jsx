"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

const stockLabels = { in_stock: "En stock", low_stock: "Stock faible", out_of_stock: "Rupture" };

export function ProductCartPanel({ initialItems }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState("");

  async function updateQuantity(item, quantity) {
    setBusyId(item.id);
    setMessage("");
    try {
      const response = await fetch("/api/cart/items/" + item.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "La quantité n’a pas été mise à jour.");
        return;
      }
      setItems((current) => current.map((row) => row.id === item.id ? { ...row, quantity } : row));
      router.refresh();
    } catch {
      setMessage("Le panier est momentanément indisponible.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeItem(item) {
    setBusyId(item.id);
    setMessage("");
    try {
      const response = await fetch("/api/cart/items/" + item.id, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "L’article n’a pas été retiré.");
        return;
      }
      setItems((current) => current.filter((row) => row.id !== item.id));
      router.refresh();
    } catch {
      setMessage("Le panier est momentanément indisponible.");
    } finally {
      setBusyId(null);
    }
  }

  if (!items.length) return <div className="flex min-h-64 flex-col items-center justify-center rounded-md border border-slate-200 bg-white px-5 py-8 text-center">
    <ShoppingBag aria-hidden="true" className="text-violet-300" size={34} strokeWidth={1.5} />
    <p className="mt-3 text-sm font-medium text-slate-700">Votre panier est vide.</p>
    <p className="mt-2 max-w-lg text-xs leading-5 text-slate-500">Ajoutez un produit disponible depuis sa fiche. Aucun prix de démonstration n’est repris.</p>
    <Link href="/products" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-md border border-slate-200 px-4 text-sm font-medium text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Voir le catalogue <ArrowRight aria-hidden="true" size={15} /></Link>
  </div>;

  const quantityTotal = items.reduce((sum, item) => sum + item.quantity, 0);
  return <div className="space-y-5">
    <p className="text-sm text-slate-600">{items.length} référence{items.length > 1 ? "s" : ""} · {quantityTotal} article{quantityTotal > 1 ? "s" : ""}</p>
    <ul className="divide-y divide-slate-100 rounded-md border border-slate-200 bg-white">
      {items.map((item) => <li key={item.id} className="flex min-w-0 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-slate-800">{item.product.name}</h3>
          <p className="mt-1 text-xs text-slate-500">{item.product.category} · {stockLabels[item.product.stockStatus] || "Disponibilité non renseignée"}</p>
          <p className="mt-2 text-xs text-slate-500">Prix et total non calculés : tarif produit absent du catalogue.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label={"Diminuer la quantité de " + item.product.name} disabled={busyId === item.id || item.quantity <= 1} onClick={() => updateQuantity(item, item.quantity - 1)} className="inline-flex size-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><Minus aria-hidden="true" size={16} /></button>
          <output aria-label={"Quantité de " + item.product.name} className="min-w-8 text-center text-sm font-semibold text-slate-800">{item.quantity}</output>
          <button type="button" aria-label={"Augmenter la quantité de " + item.product.name} disabled={busyId === item.id || item.quantity >= 99 || item.product.stockStatus === "out_of_stock"} onClick={() => updateQuantity(item, item.quantity + 1)} className="inline-flex size-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700"><Plus aria-hidden="true" size={16} /></button>
          <button type="button" aria-label={"Retirer " + item.product.name + " du panier"} disabled={busyId === item.id} onClick={() => removeItem(item)} className="inline-flex min-h-10 items-center gap-2 rounded-md px-3 text-sm text-rose-700 hover:bg-rose-50 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-700"><Trash2 aria-hidden="true" size={16} /><span>Retirer</span></button>
        </div>
      </li>)}
    </ul>
    <p aria-live="polite" className="min-h-5 text-sm text-rose-700">{message}</p>
    <aside className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
      Les prix, la devise et les frais de livraison ne sont pas définis pour ces produits. Le récapitulatif de commande reste consultable, mais aucun total ni paiement n’est simulé.
    </aside>
    <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
      <Link href="/products" className="inline-flex min-h-11 items-center justify-center rounded-md border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Continuer le catalogue</Link>
      <Link href="/checkout" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-violet-700 px-4 text-sm font-semibold text-white hover:bg-violet-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700">Vérifier la sélection <ArrowRight aria-hidden="true" size={16} /></Link>
    </div>
  </div>;
}
