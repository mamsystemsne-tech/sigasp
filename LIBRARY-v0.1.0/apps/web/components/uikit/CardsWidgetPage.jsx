import {
  Cloud,
  Database,
  Download,
  HardDrive,
} from "lucide-react";

const networkStats = [
  { label: "Sauvegardes", icon: HardDrive, featured: true },
  { label: "Bases de données", icon: Database, featured: true },
  { label: "Espace utilisé", icon: Cloud },
  { label: "Téléchargements", icon: Download },
];

function UnavailableChart({ label, className }) {
  return (
    <div
      role="img"
      aria-label={`${label} : aucune source de données connectée`}
      className={`flex items-center justify-center border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500 ${className}`}
    >
      Aucune donnée connectée
    </div>
  );
}

function WidgetCard({ children, className = "" }) {
  return (
    <article className={`min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.025)] ${className}`}>
      {children}
    </article>
  );
}

export function CardsWidgetPage() {
  return (
    <main className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate-400">Kit d’interface</p>
        <h1 className="mt-1 text-[28px] font-normal tracking-tight text-slate-700">Cartes et widgets</h1>
      </header>

      <section aria-label="Exemples de widgets du tableau de bord Gull" className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <WidgetCard className="p-5 md:col-span-6">
          <h2 className="text-base font-semibold text-slate-700">Statistiques réseau</h2>
          <p className="mt-1 text-sm text-slate-500">Aucune métrique d’infrastructure n’est connectée.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {networkStats.map(({ label, icon: Icon, featured }) => (
              <div
                key={label}
                className={`flex min-h-24 min-w-0 items-center gap-3 rounded-lg p-4 ${
                  featured ? "bg-violet-700 text-white" : "border border-slate-200 text-slate-700"
                }`}
              >
                <Icon size={28} className="shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">{label}</h3>
                  <p className={`mt-1 text-sm ${featured ? "text-violet-100" : "text-slate-500"}`}>
                    <span className="sr-only">Valeur indisponible : </span>—
                  </p>
                </div>
              </div>
            ))}
          </div>
        </WidgetCard>

        <WidgetCard className="p-5 md:col-span-6">
          <h2 className="mb-4 text-base font-semibold text-slate-700">Produits les plus vendus</h2>
          <p className="flex min-h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm text-slate-500">
            Aucun catalogue de produits connecté.
          </p>
        </WidgetCard>

        <WidgetCard className="p-5 md:col-span-4">
          <h2 className="mb-4 text-base font-semibold text-slate-700">Utilisateurs principaux</h2>
          <p className="flex min-h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm text-slate-500">
            Aucune source de données utilisateur connectée.
          </p>
        </WidgetCard>

        {["Ventes de la semaine dernière", "Ventes du mois dernier"].map((period) => (
          <WidgetCard key={period} className="md:col-span-4">
            <div className="p-5">
              <h2 className="text-sm font-medium text-slate-500">{period}</h2>
              <p className="mt-2 text-2xl font-semibold text-slate-600" aria-label="Aucune valeur de vente disponible">—</p>
            </div>
            <UnavailableChart label={period} className="h-[260px] border-x-0 border-b-0" />
          </WidgetCard>
        ))}

        <WidgetCard className="p-5 md:col-span-6">
          <h2 className="mb-4 text-base font-semibold text-slate-700">Résumé du mois dernier</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">Élément</th>
                    <th scope="col" className="px-3 py-2 font-semibold">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td colSpan={2} className="px-3 py-8 text-center text-sm text-slate-500">
                      Aucun résumé mensuel connecté.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <UnavailableChart label="Répartition mensuelle" className="min-h-48 rounded-lg" />
          </div>
        </WidgetCard>
      </section>

      <p className="text-xs text-slate-500">
        Le contenu est illustratif ; aucune donnée d’infrastructure, de catalogue, d’utilisateur, de vente ou de stock n’est connectée.
      </p>
    </main>
  );
}
