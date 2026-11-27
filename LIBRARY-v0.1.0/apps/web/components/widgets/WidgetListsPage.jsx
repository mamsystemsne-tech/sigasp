import { Activity, ChartNoAxesCombined, ClipboardList, FileClock, ShoppingBag, Users } from "lucide-react";

const groups = [
  { title: "Tasks", icon: ClipboardList, description: "Aucune tâche n’est disponible dans cette source." },
  { title: "Members", icon: Users, description: "Aucun membre n’est connecté à cette vue." },
  { title: "Widget statistics", icon: ChartNoAxesCombined, description: "Les statistiques apparaîtront lorsqu’une source de données sera reliée." },
  { title: "Authors profit", icon: Users, description: "Aucune donnée de profit ou de profil n’est affichée." },
  { title: "Latest updates", icon: FileClock, description: "Aucune mise à jour récente n’est disponible." },
  { title: "Best sellers", icon: ShoppingBag, description: "Aucune donnée de vente n’est connectée." },
  { title: "Sales statistics", icon: ChartNoAxesCombined, description: "Les séries de vente de démonstration ont été retirées." },
  { title: "Latest log", icon: FileClock, description: "Aucun journal d’activité n’est disponible." },
  { title: "Recent activities and notifications", icon: Activity, description: "Aucune activité ni notification n’est connectée." },
];

export function WidgetListsPage() {
  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Widgets / Gull</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Widgets List</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Galerie des listes et indicateurs. Les données métier s’afficheront lorsqu’une source LIBRARY correspondante sera reliée.</p>
      </header>
      <div className="grid min-w-0 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
        {groups.map(({ title, icon: Icon, description }) => (
          <section key={title} aria-labelledby={`widget-list-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`} className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">
            <header className="flex min-h-14 items-center gap-3 border-b border-slate-100 px-5 py-3">
              <Icon size={18} className="shrink-0 text-violet-700" aria-hidden="true" />
              <h2 id={`widget-list-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`} className="text-base font-semibold text-slate-800">{title}</h2>
            </header>
            <p className="m-5 flex min-h-28 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm leading-6 text-slate-500">{description}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
