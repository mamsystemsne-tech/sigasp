import { CalendarDays, Cloud, CloudSun, MapPin, ThermometerSun } from "lucide-react";

const variants = [
  { title: "Résumé météo", icon: CloudSun },
  { title: "Prévisions", icon: CalendarDays },
  { title: "Météo par lieu", icon: MapPin },
  { title: "Conditions actuelles", icon: Cloud },
  { title: "Températures", icon: ThermometerSun },
  { title: "Résumé quotidien", icon: CloudSun },
];

export function WeatherWidgetsPage() {
  return (
    <main className="min-w-0 space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Widgets / Gull</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Weather App</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Variantes de présentation météo. Les conditions et prévisions requièrent une source météo configurée.</p>
      </header>
      <div className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {variants.map(({ title, icon: Icon }, index) => (
          <section key={title} aria-labelledby={`weather-variant-${index + 1}`} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <header className="flex min-h-14 items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
              <h2 id={`weather-variant-${index + 1}`} className="text-base font-semibold text-slate-800">{title}</h2>
              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500">{index + 1}</span>
            </header>
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 bg-gradient-to-br from-sky-50 to-white px-5 py-7 text-center">
              <Icon size={30} className="text-sky-700" aria-hidden="true" />
              <p className="font-medium text-slate-700">Aucune donnée météo disponible</p>
              <p className="max-w-xs text-sm leading-6 text-slate-500">Connectez un fournisseur de météo pour afficher ce widget.</p>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
