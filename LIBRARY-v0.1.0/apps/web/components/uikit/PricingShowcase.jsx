const offers = [
  { title: "Offre exemple 1", theme: "border-violet-200", accent: "text-violet-800" },
  { title: "Offre exemple 2", theme: "border-amber-200", accent: "text-amber-800" },
  { title: "Offre exemple 3", theme: "border-emerald-200", accent: "text-emerald-800" },
];

export function PricingShowcase() {
  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="border-b border-slate-200 pb-4"><p className="text-xs font-medium text-slate-400">UI Kit / Présentation</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Grille tarifaire</h1></header>
    <div role="note" className="rounded border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">Les offres Gull, tarifs et avantages ci-dessous n’ont pas de valeur contractuelle. Les tarifs et les règles commerciales de LIBRARY restent à définir.</div>
    <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {offers.map((offer, index) => <section key={offer.title} className={`flex min-w-0 flex-col rounded-lg border-2 bg-white p-6 shadow-sm ${offer.theme}`} aria-labelledby={`offer-${index}`}>
        <h2 id={`offer-${index}`} className={`text-xl font-bold ${offer.accent}`}>{offer.title}</h2>
        <p className="mt-3 text-2xl font-semibold text-slate-700" aria-label="Tarif non défini">À définir</p>
        <p className="mt-1 text-xs text-slate-500">Tarif non configuré</p>
        <ul className="mt-6 flex-1 space-y-3 border-t border-slate-100 pt-5 text-sm text-slate-500">
          {["Fonctionnalités à définir", "Limites à définir", "Support à définir"].map((feature) => <li key={feature} className="flex gap-2"><span aria-hidden="true" className="text-slate-300">•</span>{feature}</li>)}
        </ul>
        <button type="button" disabled className="mt-6 min-h-11 cursor-not-allowed rounded bg-slate-100 px-4 text-sm font-semibold text-slate-400" title="Les offres commerciales ne sont pas configurées">Indisponible</button>
      </section>)}
    </div>
    <section className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm" aria-labelledby="compare-heading">
      <div className="border-b border-slate-200 p-5"><h2 id="compare-heading" className="text-base font-semibold text-slate-700">Comparaison des offres</h2><p className="mt-1 text-sm text-slate-500">Critères et valeurs à confirmer avant publication.</p></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[620px] border-collapse text-left text-sm"><thead><tr className="bg-slate-50 text-slate-600"><th scope="col" className="p-3">Critère</th>{offers.map((offer) => <th key={offer.title} scope="col" className="p-3">{offer.title}</th>)}</tr></thead><tbody>{["Fonctionnalités", "Limites", "Assistance"].map((criterion) => <tr key={criterion} className="border-t border-slate-100"><th scope="row" className="p-3 font-medium text-slate-700">{criterion}</th>{offers.map((offer) => <td key={offer.title} className="p-3 text-slate-500">À définir</td>)}</tr>)}</tbody></table></div>
    </section>
    <p className="border-t border-slate-200 pt-4 text-xs text-slate-400">Référence Gull : pricing-table.html · valeurs commerciales volontairement non reprises</p>
  </main>;
}
