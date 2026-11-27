import { Activity, CircleHelp, Database, Gauge, PieChart, TrendingUp } from "lucide-react";

const serverRegions = [
  "Zone de disponibilité 1",
  "Zone de disponibilité 2",
  "Zone de disponibilité 3",
  "Zone de disponibilité 4",
];

const trafficPeriods = [
  "Trafic des dernières 24 h",
  "Trafic de la dernière semaine",
  "Trafic du dernier mois",
  "Trafic des 3 derniers mois",
];

const usageMetrics = [
  { label: "Espace de stockage", detail: "Aucune source d’utilisation connectée" },
  { label: "Bande passante", detail: "Aucune source d’utilisation connectée" },
  { label: "Utilisation des données", detail: "Aucune source d’utilisation connectée" },
  { label: "Utilisation des données", detail: "Aucune source d’utilisation connectée" },
];

const distributionMetrics = [
  "Inscription / abonnement",
  "Projets en cours / terminés",
  "Inscription / abonnement",
  "Projets en cours / terminés",
];

function MetricCard({ children, className = "" }) {
  return (
    <article className={`min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.025)] ${className}`}>
      {children}
    </article>
  );
}

function UnavailableChart({ label, icon: Icon = Activity, className = "" }) {
  return (
    <div
      role="img"
      aria-label={`${label} : aucune source de données connectée`}
      className={`flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-slate-400 ${className}`}
    >
      <span className="inline-flex items-center gap-2 text-xs">
        <Icon size={15} aria-hidden="true" />
        Aucune donnée connectée
      </span>
    </div>
  );
}

export function CardsMetricsPage() {
  return (
    <main className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Cartes de métriques</h1>
      </header>

      <section aria-label="Exemples de disponibilité des serveurs" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {serverRegions.map((region) => (
          <MetricCard key={region}>
            <h2 className="mb-3 text-sm font-medium text-slate-600">{region}</h2>
            <p className="mb-3 inline-flex items-center gap-2 text-lg font-medium text-slate-500">
              <CircleHelp size={20} aria-hidden="true" />
              <span>Inconnu</span>
            </p>
            <p className="text-xs text-slate-500">Aucune source de supervision connectée</p>
          </MetricCard>
        ))}
      </section>

      <section aria-label="Exemples de métriques de trafic" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {trafficPeriods.map((period) => (
          <MetricCard key={period}>
            <h2 className="mb-1 text-sm font-medium text-slate-600">{period}</h2>
            <p className="mb-2 text-2xl font-light text-slate-500" aria-label="Aucune valeur de trafic disponible">—</p>
            <UnavailableChart label={period} className="h-[65px]" />
          </MetricCard>
        ))}
      </section>

      <section aria-label="Exemples de métriques d’utilisation" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {usageMetrics.map(({ label, detail }, index) => (
          <MetricCard key={`${label}-${index}`}>
            <h2 className="mb-2 text-sm font-medium text-slate-600">{label}</h2>
            <p className="mb-2 text-2xl font-light text-slate-500" aria-label="Aucune valeur d’utilisation disponible">—</p>
            <div className="mb-2 h-1 overflow-hidden rounded-full bg-slate-100" aria-hidden="true" />
            <p className="text-xs text-slate-500">{detail}</p>
          </MetricCard>
        ))}
      </section>

      <section aria-label="Exemples de métriques de répartition" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {distributionMetrics.map((label, index) => (
          <MetricCard key={`${label}-${index}`}>
            <h2 className="mb-1 text-sm font-medium text-slate-600">{label}</h2>
            <p className="mb-2 text-2xl font-light text-slate-500" aria-label="Aucune valeur de répartition disponible">—</p>
            <UnavailableChart label={label} icon={PieChart} className="h-[140px]" />
          </MetricCard>
        ))}
      </section>

      <section aria-label="Exemples de taux d’avancement" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2].map((item) => (
          <MetricCard key={item}>
            <h2 className="mb-2 text-sm font-medium text-slate-600">Taux d’avancement des projets</h2>
            <p className="mb-1 inline-flex items-center gap-2 text-2xl font-light text-slate-500" aria-label="Aucune valeur d’avancement disponible">
              <TrendingUp size={18} aria-hidden="true" />
              —
            </p>
            <UnavailableChart label="Avancement des projets" icon={Gauge} className="h-[60px]" />
          </MetricCard>
        ))}
      </section>

      <p className="flex items-center gap-2 text-xs text-slate-500">
        <Database size={14} aria-hidden="true" />
        Ces cartes illustrent une mise en page ; aucune donnée de supervision ou donnée métier n’est connectée.
      </p>
    </main>
  );
}
