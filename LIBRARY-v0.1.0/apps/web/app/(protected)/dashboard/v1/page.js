import {
  Activity, ArrowUpRight, BarChart3, CircleDollarSign, ContactRound,
  Package, ShoppingBasket, Users,
} from "lucide-react";
import { getDashboardV1Sales } from "@/lib/dashboard/v1-data";

export const metadata = { title: "Dashboard V1 | LIBRARY" };

// Layout and content hierarchy migrated from TEMPLATE/gull/html/src/dashboard.v1.html.
// Gull's sample metrics and table rows are intentionally not copied as live data.
const metrics = [
  { label: "New Leads", icon: ContactRound, color: "text-violet-700", bg: "bg-violet-50" },
  { label: "Sales", icon: CircleDollarSign, color: "text-violet-700", bg: "bg-violet-50" },
  { label: "Orders", icon: ShoppingBasket, color: "text-violet-700", bg: "bg-violet-50" },
  { label: "Expense", icon: Package, color: "text-violet-700", bg: "bg-violet-50" },
];

function Card({ title, children, className = "" }) {
  return <section className={`min-w-0 overflow-hidden rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)] ${className}`}>
    <div className="flex min-h-14 items-center border-b border-slate-100 px-5 py-3">
      <h2 className="text-[15px] font-semibold text-slate-700">{title}</h2>
    </div>
    <div className="p-5">{children}</div>
  </section>;
}

function ChartPlaceholder({ title, height = "h-[270px]" }) {
  return <div className={`flex ${height} flex-col items-center justify-center rounded-sm bg-slate-50/80 px-4 text-center`}>
    <BarChart3 className="text-violet-200" size={32} strokeWidth={1.4}/>
    <p className="mt-3 text-sm font-medium text-slate-600">{title}</p>
    <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">Connecter la source de données avant d’afficher des valeurs.</p>
  </div>;
}

const monthFormatter = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const usdFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });

function formatUsd(cents) {
  return usdFormatter.format(Number(cents) / 100);
}

function SalesChart({ sales }) {
  if (!sales?.yearCount) return <ChartPlaceholder title="Aucune facture émise cette année n’est marquée payée" />;
  const maxCents = sales.monthlyCents.reduce((max, month) => month.cents > max ? month.cents : max, 0n);

  return (
    <div>
      <div role="img" aria-label={`Factures émises en ${sales.year} et actuellement marquées payées, total ${formatUsd(sales.yearCents)}`} className="flex h-[270px] min-w-0 flex-col justify-end rounded-sm bg-slate-50/80 p-4">
        <div className="flex min-h-0 flex-1 items-end gap-1.5 border-b border-slate-200 sm:gap-2" aria-hidden="true">
          {sales.monthlyCents.map(({ month, cents }) => {
            const height = maxCents === 0n ? 0 : Math.max(4, Math.round(Number((cents * 100n) / maxCents)));
            return <div key={month} title={`${monthFormatter.format(new Date(Date.UTC(sales.year, month, 1)))} : ${formatUsd(cents)}`} className="flex min-w-0 flex-1 items-end justify-center">
              <span className="w-full max-w-8 rounded-t bg-violet-500" style={{ height: `${height}%` }} />
            </div>;
          })}
        </div>
        <ol className="mt-2 grid grid-cols-12 gap-1 text-center text-[10px] text-slate-400" aria-hidden="true">
          {sales.monthlyCents.map(({ month }) => <li key={month}>{monthFormatter.format(new Date(Date.UTC(sales.year, month, 1))).replace(".", "")}</li>)}
        </ol>
      </div>
      <table className="sr-only">
        <caption>Montants mensuels des factures émises en {sales.year} et actuellement marquées payées, en dollars américains</caption>
        <thead><tr><th scope="col">Mois</th><th scope="col">Total</th><th scope="col">Nombre de factures</th></tr></thead>
        <tbody>{sales.monthlyCents.map(({ month, cents, count }) => <tr key={month}><th scope="row">{monthFormatter.format(new Date(Date.UTC(sales.year, month, 1)))}</th><td>{formatUsd(cents)}</td><td>{count}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function EmptyTable() {
  return <div className="overflow-x-auto">
    <table className="w-full min-w-[560px] border-collapse text-left text-sm">
      <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th className="px-3 py-3 font-semibold">#</th><th className="px-3 py-3 font-semibold">Name</th><th className="px-3 py-3 font-semibold">Email</th><th className="px-3 py-3 font-semibold">Status</th><th className="px-3 py-3 font-semibold">Action</th></tr></thead>
      <tbody><tr><td colSpan={5} className="px-3 py-12 text-center"><Users className="mx-auto text-slate-300" size={25}/><p className="mt-3 text-sm font-medium text-slate-600">No users to display</p><p className="mt-1 text-xs text-slate-400">The source table is not connected yet.</p></td></tr></tbody>
    </table>
  </div>;
}

export default async function DashboardV1Page() {
  const sales = await getDashboardV1Sales();
  return <div className="space-y-6">
    <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div><p className="text-xs font-medium text-slate-400">Dashboard / Version 1</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Version 1</h1></div>
      <div className="inline-flex w-fit items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800"><Activity size={14}/> Gull HTML reference</div>
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({ label, icon: Icon, color, bg }) => <article key={label} className="flex min-h-[112px] items-center gap-4 rounded-md border border-slate-200/80 bg-white px-5 py-5 shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
        <span className={`flex size-14 shrink-0 items-center justify-center rounded-full ${bg} ${color}`}><Icon size={25} strokeWidth={1.6}/></span>
        <div className="min-w-0"><p className="text-sm text-slate-500">{label === "Sales" ? "Paid invoices" : label}</p><p className="mt-1 text-2xl font-semibold leading-none text-slate-700">{label === "Sales" && sales ? formatUsd(sales.yearCents) : "—"}</p><p className="mt-2 text-[11px] text-slate-400">{label === "Sales" && sales ? `${sales.yearCount} facture(s) émise(s) et marquée(s) payée(s) · ${sales.year}` : "Data source pending"}</p></div>
      </article>)}
    </div>

    <div className="grid gap-5 xl:grid-cols-3">
      <Card title="This Year Sales" className="xl:col-span-2"><SalesChart sales={sales} /></Card>
      <Card title="Sales by Countries"><ChartPlaceholder title="Country distribution"/></Card>
    </div>

    <div className="grid gap-5 xl:grid-cols-2">
      <div className="grid gap-5 sm:grid-cols-2">
        <Card title="Last Month Sales"><p className="text-sm text-slate-500">Factures émises le mois précédent, actuellement marquées payées</p><p className="mt-2 text-2xl font-semibold text-violet-700">{sales ? formatUsd(sales.previousMonthCents) : "—"}</p><p className="mt-1 text-xs text-slate-400">{sales ? `${sales.previousMonthCount} facture(s)` : "Source unavailable"}</p></Card>
        <Card title="Last Week Sales"><p className="text-sm text-slate-500">Factures émises la semaine précédente, actuellement marquées payées</p><p className="mt-2 text-2xl font-semibold text-amber-600">{sales ? formatUsd(sales.previousWeekCents) : "—"}</p><p className="mt-1 text-xs text-slate-400">{sales ? `${sales.previousWeekCount} facture(s)` : "Source unavailable"}</p></Card>
      </div>
      <Card title="New Users"><EmptyTable/></Card>
    </div>

    <div className="grid gap-5 xl:grid-cols-2">
      <Card title="Top Selling Products"><ChartPlaceholder title="Product ranking unavailable" height="h-[210px]"/></Card>
      <Card title="Last 20 Day Leads"><ChartPlaceholder title="Lead activity unavailable" height="h-[210px]"/></Card>
    </div>

    <footer className="flex flex-col gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between"><span>LIBRARY · Gull HTML dashboard V1 migration</span><span className="inline-flex items-center gap-1">Visual structure migrated <ArrowUpRight size={13}/></span></footer>
  </div>;
}
