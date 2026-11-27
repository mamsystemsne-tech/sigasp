import { ProductCartPanel } from "@/components/products/ProductCartPanel";
import { getOwnedCartItems } from "@/lib/products/cart-data";

export const metadata = { title: "Panier" };

export default async function CartPage() {
  const cart = await getOwnedCartItems();
  return <div className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">Applications / Panier</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Panier</h1></header>
    <section aria-labelledby="cart-heading"><h2 id="cart-heading" className="mb-4 text-base font-semibold text-slate-700">Articles</h2><ProductCartPanel initialItems={cart?.items ?? []} /></section>
    <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">Source Gull : product-cart.html · panier persistant du compte connecté.</footer>
  </div>;
}
