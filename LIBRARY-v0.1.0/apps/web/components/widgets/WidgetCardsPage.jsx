import { CloudSun, ContactRound, History } from "lucide-react";

const panels = [
  { title: "Profile cards", icon: ContactRound, message: "Aucun profil n’est disponible dans cette galerie." },
  { title: "Weather cards", icon: CloudSun, message: "Aucune source météo n’est configurée." },
  { title: "Timeline", icon: History, message: "Aucune activité n’est disponible." },
  { title: "Contact form", icon: ContactRound, message: "L’envoi de messages n’est pas activé sur cette page." },
];

export function WidgetCardsPage() {
  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Widgets / Gull</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Widget Card</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Galerie de cartes visuelles. Les données personnelles, météo et interactions nécessitent leurs sources propres.</p>
      </header>
      <div className="grid min-w-0 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
        {panels.map(({ title, icon: Icon, message }) => (
          <section key={title} aria-labelledby={`widget-card-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`} className="min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm">
            <header className="flex min-h-14 items-center gap-3 border-b border-slate-100 px-5 py-3">
              <Icon size={18} className="shrink-0 text-violet-700" aria-hidden="true" />
              <h2 id={`widget-card-${title.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-")}`} className="text-base font-semibold text-slate-800">{title}</h2>
            </header>
            <div className="p-5"><div className="flex min-h-40 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm leading-6 text-slate-500">{message}</div></div>
          </section>
        ))}
      </div>
    </main>
  );
}
