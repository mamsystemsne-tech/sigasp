import {
  Activity, ArrowUpRight, Bell, ChartNoAxesCombined, CloudDownload, PackageSearch,
  Database, HardDrive, Network, ShieldCheck, Users,
} from "lucide-react";
import Link from "next/link";
import { getOwnedTaskSummary } from "@/lib/dashboard/v3-data";
import { getRecentOwnedProducts } from "@/lib/products/data";

export const metadata = { title: "Dashboard V3 | LIBRARY" };

function Panel({ title, children, className = "" }) {
  return (
    <section className={`min-w-0 overflow-hidden rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,.035)] ${className}`}>
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-[15px] font-semibold text-slate-700">{title}</h2>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Placeholder({ label, height = "h-48" }) {
  return (
    <div className={`flex ${height} flex-col items-center justify-center rounded-sm bg-slate-50 px-4 text-center`}>
      <ChartNoAxesCombined size={28} className="text-violet-200" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-400">Connecter une source de données avant d’afficher des valeurs.</p>
    </div>
  );
}

function TaskCompletion({ summary, active = false }) {
  if (!summary) return <Placeholder label="Source de tâches indisponible" height="h-28" />;
  if (!summary.total) return <Placeholder label="Aucune tâche enregistrée" height="h-28" />;
  if (active) return <div className="flex h-28 items-center justify-center rounded-sm bg-slate-50 text-center"><p className="text-sm text-slate-600"><span className="text-2xl font-semibold text-slate-700">{summary.active}</span><br />tâches non résolues ou fermées</p></div>;
  return <div className="flex h-28 flex-col justify-center gap-3 rounded-sm bg-slate-50 px-5"><div className="flex items-baseline justify-between gap-3"><span className="text-sm text-slate-600">Tâches résolues ou fermées</span><strong className="text-xl text-slate-700">{summary.completionPercent}%</strong></div><div role="progressbar" aria-label="Taux de tâches résolues ou fermées" aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary.completionPercent} className="h-2 overflow-hidden rounded-full bg-slate-200"><span className="block h-full rounded-full bg-violet-500" style={{ width: `${summary.completionPercent}%` }} /></div><p className="text-xs text-slate-400">{summary.completed} sur {summary.total} tâche(s) de ce compte</p></div>;
}

function StatCard({ icon: Icon, index }) {
  return (
    <article className="flex min-h-28 min-w-0 items-center gap-4 rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,.035)]">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-700"><Icon size={22} aria-hidden="true" /></span>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">Indicateur Gull {index}</p>
        <p className="mt-1 text-2xl font-semibold text-slate-700">—</p>
        <p className="mt-1 text-[11px] text-slate-400">Libellé métier et source à définir</p>
      </div>
    </article>
  );
}

function EmptyState({ icon: Icon, title, description, className = "" }) {
  return (
    <div className={`flex min-h-40 flex-col items-center justify-center px-4 text-center ${className}`}>
      <Icon size={27} className="text-slate-300" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-slate-600">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-400">{description}</p>
    </div>
  );
}

function ProductList({ products, compact = false }) {
  if (!products.length) return <EmptyState icon={PackageSearch} title="Aucun produit à afficher" description="Votre catalogue est vide." />;
  return <ul className="space-y-3">{products.map((product) => <li key={product.id} className={compact ? "flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0" : "rounded border border-slate-100 p-3"}>
    <div className="min-w-0"><Link className="rounded-sm text-sm font-semibold text-slate-700 hover:text-violet-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-600" href={`/product/${product.id}`}>{product.name}</Link><p className="mt-1 text-xs text-slate-500">{product.category}</p>{!compact && <p className="mt-2 text-xs leading-5 text-slate-500">{product.description || "Description non renseignée."}</p>}</div>
    <span className="shrink-0 text-xs text-slate-500">{product.stockStatus}</span>
  </li>)}</ul>;
}

function ServiceMetric({ icon: Icon, label, tone = "violet" }) {
  const tones = {
    violet: "bg-violet-50 text-violet-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <div className="flex min-w-0 items-center gap-3 rounded-md border border-slate-100 p-4">
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}><Icon size={19} aria-hidden="true" /></span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        <p className="mt-1 text-xs text-slate-400">Source non connectée</p>
      </div>
    </div>
  );
}

export default async function DashboardV3Page() {
  const [taskSummary, products] = await Promise.all([getOwnedTaskSummary(), getRecentOwnedProducts()]);
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs text-slate-400">Dashboard / Version 3</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Version 3</h1></div>
        <span className="inline-flex w-fit items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800"><Activity size={14} aria-hidden="true" /> Référence Gull HTML</span>
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Network} index="13" />
        <StatCard icon={ShieldCheck} index="14" />
        <StatCard icon={Database} index="15" />
        <StatCard icon={HardDrive} index="16" />
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Panel title="Network Stats">
            <p className="mb-4 text-sm text-slate-500">Les indicateurs de serveur restent vides jusqu’à connexion de leurs sources.</p>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <ServiceMetric icon={ShieldCheck} label="Backups" />
              <ServiceMetric icon={Database} label="Databases" tone="blue" />
              <ServiceMetric icon={HardDrive} label="Space used" tone="green" />
              <ServiceMetric icon={CloudDownload} label="Downloaded" tone="amber" />
            </div>
          </Panel>
          <div className="grid min-w-0 gap-5 md:grid-cols-2">
            <Panel title="Profil"><EmptyState icon={Users} title="Aucun profil à afficher" description="Le profil de démonstration Gull a été retiré." /></Panel>
            <Panel title="Profil"><EmptyState icon={Users} title="Aucun profil à afficher" description="Le profil de démonstration Gull a été retiré." /></Panel>
          </div>
          <Panel title="Produits recents"><ProductList products={products} /></Panel>
          <Panel title="Catalogue produits"><ProductList products={products} compact /></Panel>
          <Panel title="Recent Notifications">
            <EmptyState icon={Bell} title="Aucune notification disponible" description="Aucun événement de démonstration n’est présenté comme une activité réelle." />
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel title="Basic Column chart"><Placeholder label="Graphique en colonnes" height="h-[270px]" /></Panel>
          <Panel title="Payment Form #01">
            <form className="grid gap-4" noValidate>
              <p className="text-sm leading-6 text-slate-500">Maquette désactivée : aucun paiement n’est traité et aucune donnée de carte n’est acceptée ou transmise.</p>
              <fieldset disabled className="grid gap-4 disabled:opacity-70">
                <legend className="sr-only">Champs de paiement désactivés</legend>
                <label className="grid gap-1.5 text-sm text-slate-600">Nom complet<input autoComplete="off" placeholder="Paiement non configuré" className="min-h-11 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm disabled:cursor-not-allowed" /></label>
                <label className="grid gap-1.5 text-sm text-slate-600">Carte bancaire<input autoComplete="off" placeholder="Saisie désactivée" className="min-h-11 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm disabled:cursor-not-allowed" /></label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm text-slate-600">Expiration<input autoComplete="off" placeholder="Non configurée" className="min-h-11 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm disabled:cursor-not-allowed" /></label>
                  <label className="grid gap-1.5 text-sm text-slate-600">Code de sécurité<input autoComplete="off" placeholder="Non configuré" className="min-h-11 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm disabled:cursor-not-allowed" /></label>
                </div>
                <button type="button" disabled className="min-h-11 rounded-md bg-violet-200 px-4 py-2.5 text-sm font-semibold text-violet-500 disabled:cursor-not-allowed">Paiement désactivé</button>
              </fieldset>
            </form>
          </Panel>
          <div className="grid min-w-0 gap-5 sm:grid-cols-2 xl:grid-cols-1">
            <Panel title="Taux de tâches"><TaskCompletion summary={taskSummary} /></Panel>
            <Panel title="Tâches actives"><TaskCompletion summary={taskSummary} active /></Panel>
          </div>
          <Panel title="Developers">
            <EmptyState icon={Users} title="Aucun profil développeur disponible" description="Les profils, progressions et boutons Follow de démonstration sont exclus." />
          </Panel>
        </div>
      </div>

      <footer className="flex flex-col gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400 sm:flex-row sm:justify-between">
        <span>LIBRARY · Migration Gull HTML V3</span>
        <span className="inline-flex items-center gap-1">Structure adaptée <ArrowUpRight size={13} aria-hidden="true" /></span>
      </footer>
    </div>
  );
}
