import Link from "next/link";
import { ArrowLeft, PackageSearch } from "lucide-react";
import { AddProductToCartButton } from "@/components/products/AddProductToCartButton";

const stockLabels = { in_stock: "En stock", low_stock: "Stock faible", out_of_stock: "Rupture" };

export function ProductDetailView({ product }) {
  return <div className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">Applications / Fiche produit</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">{product.name}</h1></header>
    <article className="grid min-w-0 gap-5 rounded-md border border-slate-200 bg-white p-5 shadow-sm lg:grid-cols-[minmax(0,1fr)_minmax(260px,1fr)]">
      <section aria-labelledby="product-information"><h2 id="product-information" className="text-base font-semibold text-slate-700">Caractéristiques</h2><dl className="mt-4 space-y-3 text-sm"><div><dt className="font-medium text-slate-500">Catégorie</dt><dd className="mt-1 text-slate-800">{product.category}</dd></div><div><dt className="font-medium text-slate-500">Disponibilité</dt><dd className="mt-1 text-slate-800">{stockLabels[product.stockStatus] || "Statut de stock non renseigné"}</dd></div></dl></section>
      <section aria-labelledby="product-description"><h2 id="product-description" className="text-base font-semibold text-slate-700">Description</h2><p className="mt-4 text-sm leading-6 text-slate-600">{product.description || "Description non renseignée."}</p><div className="mt-5 flex min-h-12 items-center gap-3 rounded bg-slate-50 px-4 py-3 text-xs text-slate-500"><PackageSearch size={18} aria-hidden="true" />Prix et médias vérifiés indisponibles pour ce produit.</div><AddProductToCartButton productId={product.id} available={product.stockStatus !== "out_of_stock"} /></section>
    </article>
    <Link className="inline-flex min-h-10 items-center gap-2 rounded px-2 text-sm text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600" href="/products"><ArrowLeft size={16} aria-hidden="true" />Retour au catalogue</Link>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Source Gull : product-detail.html · avis et prix non configurés; ajout au panier persistant.</p>
  </div>;
}
