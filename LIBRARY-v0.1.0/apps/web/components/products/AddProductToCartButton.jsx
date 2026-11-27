"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag } from "lucide-react";

export function AddProductToCartButton({ productId, available }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function addToCart() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.error || "Le produit n’a pas pu être ajouté.");
        return;
      }
      setMessage("Produit ajouté au panier.");
      router.refresh();
    } catch {
      setMessage("Le panier est momentanément indisponible.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-5">
    <button type="button" disabled={!available || busy} onClick={addToCart} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700">
      <ShoppingBag aria-hidden="true" size={17} />{busy ? "Ajout…" : available ? "Ajouter au panier" : "Indisponible"}
    </button>
    <p aria-live="polite" className="mt-2 min-h-5 text-xs text-slate-600">{message}</p>
  </div>;
}
