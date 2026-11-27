import { ChartNoAxesCombined, CircleDollarSign, MessageSquareText, UsersRound } from "lucide-react";

const groups = [
  { title: "Income and approvals", icon: CircleDollarSign, description: "Aucune donnée de revenus ou d’approbation n’est connectée." },
  { title: "Transactions and sales", icon: ChartNoAxesCombined, description: "Les montants et séries de démonstration ont été retirés." },
  { title: "Engagement", icon: MessageSquareText, description: "Aucune source d’approbations, commentaires, contributions ou abonnements n’est configurée." },
  { title: "Service and territory", icon: UsersRound, description: "Aucune donnée de support ou de territoire n’est disponible." },
];

export function WidgetStatisticsPage() {
  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Widgets / Gull</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Widgets Statistics</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Galerie d’indicateurs. Les valeurs et graphiques ne s’affichent qu’après connexion de sources LIBRARY correspondantes.</p>
      </header>
      <div className="grid min-w-0 gap-5 sm:grid-cols-2">
        {groups.map(({ title, icon: Icon, description }) => (
          <section key={title} aria-labelledby={`widget-stat-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`} className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">
            <header className="flex min-h-14 items-center gap-3 border-b border-slate-100 px-5 py-3"><Icon size={18} className="shrink-0 text-violet-700" aria-hidden="true" /><h2 id={`widget-stat-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`} className="text-base font-semibold text-slate-800">{title}</h2></header>
            <div className="p-5"><div className="flex min-h-40 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm leading-6 text-slate-500">{description}</div></div>
          </section>
        ))}
      </div>
    </main>
  );
}
