import {
  Activity, ArrowUpRight, Bell, ChartNoAxesCombined, CircleDollarSign,
  HardDrive, Settings, Upload, Users,
} from "lucide-react";
import { PaidInvoiceSalesChart } from "@/components/dashboard/PaidInvoiceSalesChart";
import { AdminRecentUsersTable } from "@/components/dashboard/AdminRecentUsersTable";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";
import { getAdminRecentUsers } from "@/lib/users/admin-users";
import { getOwnedRecentPaidInvoices } from "@/lib/dashboard/recent-paid-invoices";
import { RecentPaidInvoicesTable } from "@/components/dashboard/RecentPaidInvoicesTable";
import { getOwnedInvoiceItemHighlights } from "@/lib/dashboard/invoice-item-highlights";
import { BestSellersTabs } from "@/components/dashboard/BestSellersTabs";
import { DashboardContactsPanel } from "@/components/dashboard/DashboardContactsPanel";
import { getOwnedDashboardContacts } from "@/lib/contacts/dashboard-contacts";
import { getOwnedDashboardInboxMessages } from "@/lib/inbox/dashboard-messages";
import { DashboardInboxMessagesPanel } from "@/components/dashboard/DashboardInboxMessagesPanel";

export const metadata = { title: "Dashboard V2 | LIBRARY" };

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

function EmptyChart({ label, height = "h-48" }) {
  return (
    <div className={`flex ${height} flex-col items-center justify-center rounded-sm bg-slate-50 px-4 text-center`}>
      <ChartNoAxesCombined size={28} className="text-violet-200" strokeWidth={1.5} aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">Les données Gull de démonstration ne sont pas importées comme données réelles.</p>
    </div>
  );
}

function Metric({ icon: Icon, title, tone = "violet", labelled = true, value, description }) {
  const tones = {
    violet: "bg-violet-50 text-violet-700",
    blue: "bg-blue-50 text-blue-700",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };

  return (
    <article className="flex min-h-28 min-w-0 flex-col items-center justify-center rounded-md border border-slate-200/80 bg-white p-4 text-center shadow-[0_2px_8px_rgba(0,0,0,.035)]">
      <span className={`flex size-10 items-center justify-center rounded-full ${tones[tone]}`}><Icon size={20} aria-hidden="true" /></span>
      {labelled ? <p className="mt-2 text-sm text-slate-500">{title}</p> : <p className="sr-only">{title}</p>}
      <p className="mt-1 text-xl font-semibold text-slate-700">{value ?? "—"}</p>
      <p className="mt-1 text-[11px] text-slate-400">{description ?? (labelled ? "Source non connectée" : "Mesure sans libellé dans Gull")}</p>
    </article>
  );
}

function EmptyTable({ columns, label }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
            {columns.map((column) => <th key={column} scope="col" className="px-3 py-3 font-semibold">{column}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr><td colSpan={columns.length} className="px-3 py-10 text-center text-xs text-slate-400">{label}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center text-center">
      <Icon size={27} className="text-slate-300" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-slate-600">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-5 text-slate-400">{description}</p>
    </div>
  );
}

const usdFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });
const formatUsd = (cents) => usdFormatter.format(Number(cents) / 100);

function PaidInvoiceMonthSummary({ sales }) {
  if (!sales) return <EmptyTable columns={["Item", "Status"]} label="Source de factures indisponible." />;
  return <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm">
    <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th scope="col" className="px-3 py-3 font-semibold">Item</th><th scope="col" className="px-3 py-3 font-semibold">Status</th></tr></thead>
    <tbody><tr className="border-b border-slate-100"><th scope="row" className="px-3 py-4 font-medium text-slate-700">Factures émises le mois précédent et marquées payées</th><td className="px-3 py-4 text-slate-600">{sales.previousMonthCount} · {formatUsd(sales.previousMonthCents)}</td></tr></tbody>
  </table></div>;
}

export default async function DashboardV2Page() {
  const [sales, userDirectory, recentInvoices, itemHighlights, contacts, inboxMessages] = await Promise.all([
    getPaidInvoiceSalesSummary(),
    getAdminRecentUsers(),
    getOwnedRecentPaidInvoices(),
    getOwnedInvoiceItemHighlights(),
    getOwnedDashboardContacts(),
    getOwnedDashboardInboxMessages(),
  ]);
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs text-slate-400">Dashboard / Version 2</p><h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Version 2</h1></div>
        <span className="inline-flex w-fit items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800"><Activity size={14} aria-hidden="true" /> Référence Gull HTML</span>
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <div className="grid min-w-0 grid-cols-2 gap-4 md:grid-cols-3">
          <Metric icon={Upload} title="Today's Upload" />
          <Metric icon={Users} title="New Users" tone="blue" />
          <Metric icon={CircleDollarSign} title="Total sales" tone="green" value={sales ? formatUsd(sales.yearCents) : undefined} description={sales ? `${sales.yearCount} facture(s) émise(s) et marquée(s) payée(s) · ${sales.year}` : "Source de factures indisponible"} />
          <Metric icon={CircleDollarSign} title="Indicateur secondaire 1" labelled={false} />
          <Metric icon={Settings} title="Indicateur secondaire 2" tone="amber" labelled={false} />
          <Metric icon={Bell} title="Indicateur secondaire 3" tone="blue" labelled={false} />
        </div>
        <Panel title="Sales"><PaidInvoiceSalesChart sales={sales} heightClass="h-[340px]" /></Panel>
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <Panel title="Last Month Summary">
          <div className="grid min-w-0 gap-5 md:grid-cols-2">
            <PaidInvoiceMonthSummary sales={sales} />
            <EmptyChart label="Tendance mensuelle" height="h-52" />
          </div>
        </Panel>
        <Panel title="Top Authors">
          <EmptyState icon={Users} title="Aucun auteur à afficher" description="Les profils apparaîtront après connexion d’une source de données." />
        </Panel>
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <Panel title="New Users">
          <AdminRecentUsersTable directory={userDirectory} />
        </Panel>
        <Panel title="Total Sales">
          <RecentPaidInvoicesTable invoices={recentInvoices} />
        </Panel>
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-3">
        <Panel title="Travel Different Countries">
          <ul className="space-y-4">
            {["Uganda", "U.S.A", "Canada", "France"].map((country) => (
              <li key={country} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0">
                <span className="text-sm text-slate-600">From {country}</span>
                <span className="text-xs text-slate-400">Source non connectée</span>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Contacts">
          <DashboardContactsPanel initialContacts={contacts} />
        </Panel>
        <Panel title="Messages reçus">
          <DashboardInboxMessagesPanel messages={inboxMessages} />
        </Panel>
      </div>

      <div className="grid min-w-0 gap-5 xl:grid-cols-2">
        <Panel title="Best Sellers">
          <BestSellersTabs highlights={itemHighlights} />
        </Panel>
        <Panel title="Latest Log">
          <EmptyState icon={Activity} title="Aucune activité disponible" description="Les événements apparaîtront après connexion d’une source métier." />
        </Panel>
      </div>

      <footer className="flex flex-col gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400 sm:flex-row sm:justify-between">
        <span>LIBRARY · Migration Gull HTML V2</span>
        <span className="inline-flex items-center gap-1">Structure adaptée <ArrowUpRight size={13} aria-hidden="true" /></span>
      </footer>
    </div>
  );
}
