import Link from "next/link";
import { PackageSearch } from "lucide-react";

const stockLabels = { in_stock: "En stock", low_stock: "Stock faible", out_of_stock: "Rupture" };

export function ProductCatalogPage({ products }) {
  return <div className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">Applications / Produits</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Catalogue produits</h1></header>
    {products.length === 0 ? <div className="flex min-h-64 flex-col items-center justify-center rounded-md border border-slate-200 bg-white px-5 py-8 text-center" role="status"><PackageSearch aria-hidden="true" className="text-violet-300" size={34} strokeWidth={1.5} /><p className="mt-3 text-sm font-medium text-slate-700">Aucun produit dans votre catalogue.</p><p className="mt-2 max-w-lg text-xs leading-5 text-slate-500">Les produits appartenant à votre compte apparaîtront ici. Aucun prix ni article de démonstration n’est affiché.</p></div> : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{products.map((product) => <li key={product.id} className="min-w-0 rounded-md border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-medium text-violet-700">{product.category}</p><h2 className="mt-2 text-base font-semibold text-slate-800"><Link className="rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600" href={`/product/${product.id}`}>{product.name}</Link></h2><p className="mt-3 text-sm leading-6 text-slate-600">{product.description || "Description non renseignée."}</p><p className="mt-4 text-xs text-slate-500">{stockLabels[product.stockStatus] || "Statut de stock non renseigné"}</p></li>)}</ul>}
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Source Gull : product-list.html · Prix et commande non configurés</p>
  </div>;
}
