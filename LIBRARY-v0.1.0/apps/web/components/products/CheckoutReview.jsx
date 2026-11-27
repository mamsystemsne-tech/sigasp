import Link from "next/link";
import { ArrowLeft, CreditCard, ShoppingBag } from "lucide-react";

export function CheckoutReview({ items }) {
  const quantityTotal = items.reduce((sum, item) => sum + item.quantity, 0);
  return <div className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">Applications / Commande</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Vérification de la commande</h1></header>
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
      <section className="min-w-0 rounded-md border border-slate-200 bg-white p-5 shadow-sm" aria-labelledby="checkout-items-heading">
        <h2 id="checkout-items-heading" className="text-base font-semibold text-slate-700">Articles du panier</h2>
        {!items.length ? <div className="mt-5 flex min-h-48 flex-col items-center justify-center rounded bg-slate-50 p-5 text-center" role="status"><ShoppingBag aria-hidden="true" className="text-violet-300" size={32} /><p className="mt-3 text-sm font-medium text-slate-700">Aucun article à vérifier.</p><Link className="mt-3 rounded px-3 py-2 text-sm text-violet-700 hover:bg-violet-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-700" href="/products">Retour au catalogue</Link></div> : <>
          <ul className="mt-4 divide-y divide-slate-100 rounded border border-slate-200">
            {items.map((item) => <li key={item.id} className="flex min-w-0 flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><h3 className="truncate text-sm font-semibold text-slate-800">{item.product.name}</h3><p className="mt-1 text-xs text-slate-500">{item.product.category}</p></div><p className="text-sm text-slate-700">Quantité : {item.quantity}</p></li>)}
          </ul>
          <p className="mt-3 text-sm text-slate-600">{items.length} référence{items.length > 1 ? "s" : ""} · {quantityTotal} article{quantityTotal > 1 ? "s" : ""}</p>
        </>}
      </section>
      <aside className="h-fit rounded-md border border-amber-200 bg-amber-50 p-5" aria-labelledby="checkout-blocked-heading">
        <h2 id="checkout-blocked-heading" className="flex items-center gap-2 text-sm font-semibold text-amber-950"><CreditCard aria-hidden="true" size={17} />Commande non finalisable</h2>
        <p className="mt-3 text-sm leading-6 text-amber-950">Le catalogue ne définit pas les prix, la devise, les règles de livraison ni un fournisseur de paiement. Aucun montant, formulaire bancaire ou commande payée n’est créé.</p>
        <p className="mt-3 text-xs leading-5 text-amber-900">Ces coordonnées commerciales devront être définies avant d’activer l’adresse, la facturation et le paiement.</p>
        <Link href="/cart" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded border border-amber-300 bg-white px-3 text-sm font-medium text-amber-950 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-700"><ArrowLeft aria-hidden="true" size={15} />Modifier le panier</Link>
      </aside>
    </div>
    <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">Source Gull : checkout.html · récapitulatif owner-scoped; paiement en attente de contrat.</footer>
  </div>;
}
