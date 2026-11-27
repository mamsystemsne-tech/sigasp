import Image from "next/image";
import { Cloud, ShoppingCart } from "lucide-react";

const longImage = "/gull-assets/images/photo-long-3.jpg";
const wideImage = "/gull-assets/images/photo-wide-1.jpg";

function UnavailableCartAction({ compact = false }) {
  return (
    <button
      type="button"
      disabled
      aria-label="Action panier indisponible ; exemple visuel uniquement"
      title="Aucun panier n’est connecté"
      className={`inline-flex shrink-0 items-center justify-center border-slate-200 text-slate-400 disabled:cursor-not-allowed ${
        compact ? "h-12 w-12 border-l" : "gap-2 rounded-md border px-4 py-2 text-sm"
      }`}
    >
      <ShoppingCart size={compact ? 20 : 16} aria-hidden="true" />
      {!compact && "Achat indisponible"}
    </button>
  );
}

export function CardsEcommercePage() {
  return (
    <main className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kits UI</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Cartes e-commerce</h1>
      </header>

      <section aria-label="Exemples de cartes e-commerce Gull" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <article className="flex min-h-full flex-col items-center rounded-xl border border-slate-200 bg-white p-6 text-center shadow-[0_2px_8px_rgba(0,0,0,0.025)] lg:col-span-3">
          <Cloud size={76} strokeWidth={1.5} className="mb-4 text-violet-600" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-violet-700">Carte produit Cloud</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Exemple visuel uniquement. Aucun catalogue ni parcours d’achat n’est connecté.
          </p>
          <button
            type="button"
            disabled
            aria-label="Achat indisponible ; exemple visuel uniquement"
            className="mt-5 rounded-full bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Achat indisponible
          </button>
        </article>

        <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)] lg:col-span-3">
          <div className="relative aspect-[4/3] bg-slate-100">
            <Image
              src={longImage}
              alt=""
              fill
              sizes="(max-width: 1023px) 100vw, 25vw"
              className="object-cover"
            />
          </div>
          <div className="flex min-h-20 items-center justify-between">
            <div className="min-w-0 p-4">
              <h2 className="truncate font-semibold text-slate-700">Carte produit illustrée</h2>
              <p className="mt-1 text-sm text-slate-500" aria-label="Aucun prix configuré">
                —
              </p>
            </div>
            <UnavailableCartAction compact />
          </div>
        </article>

        <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)] lg:col-span-6">
          <div className="flex h-full flex-col sm:flex-row">
            <div className="relative min-h-52 bg-slate-100 sm:min-h-[220px] sm:w-2/5 sm:shrink-0">
              <Image
                src={wideImage}
                alt=""
                fill
                sizes="(max-width: 639px) 100vw, (max-width: 1023px) 40vw, 20vw"
                className="object-cover"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col p-5">
              <h2 className="font-semibold text-slate-700">Carte produit à la une</h2>
              <p className="mt-1 text-xs text-slate-500">Vendeur non configuré</p>
              <p className="mt-2 font-medium text-slate-700" aria-label="Aucun prix configuré">
                —
              </p>
              <p className="mt-3 flex-1 text-sm leading-6 text-slate-600">
                Aucune description de produit n’est associée à cet aperçu.
              </p>
              <div className="mt-4">
                <UnavailableCartAction />
              </div>
            </div>
          </div>
        </article>
      </section>
    </main>
  );
}
