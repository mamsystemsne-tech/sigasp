import {
  Activity,
  ArrowLeftRight,
  BadgeCheck,
  ChartNoAxesCombined,
  CircleDollarSign,
  ShoppingCart,
} from "lucide-react";
import { PaidInvoiceSalesChart } from "@/components/dashboard/PaidInvoiceSalesChart";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";
import { getAdminRecentUsers } from "@/lib/users/admin-users";

export const metadata = { title: "Dashboard V4 | LIBRARY" };
const usdFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD" });
const userDateFormatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" });

function Panel({ title, children, className = "" }) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,.035)] ${className}`}
    >
      <header className="border-b border-slate-100 px-5 py-4">
        <h2 className="text-[15px] font-semibold text-slate-700">{title}</h2>
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Placeholder({ label, height = "h-48" }) {
  return (
    <div
      className={`flex ${height} flex-col items-center justify-center rounded-sm bg-slate-50 px-4 text-center`}
    >
      <ChartNoAxesCombined size={28} aria-hidden="true" className="text-violet-200" />
      <p className="mt-3 text-sm font-medium text-slate-600">{label}</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-400">
        Aucune donnée métier n’est connectée. Les exemples Gull ne sont pas des données de production.
      </p>
    </div>
  );
}

function Stat({ icon: Icon, label, value = "—", sourceLabel = "Source non connectée" }) {
  return (
    <article className="flex min-h-28 items-center gap-4 rounded-md border border-slate-200/80 bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,.035)]">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-700">
        <Icon size={22} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium uppercase text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-slate-700">{value}</p>
        <p className="mt-1 text-[11px] text-slate-400">{sourceLabel}</p>
      </div>
    </article>
  );
}

function EmptyTable({ columns, label }) {
  return (
    <div className="overflow-x-auto">
      <table aria-label={label} className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
            {columns.map((column) => (
              <th key={column} scope="col" className="px-3 py-3 font-semibold">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={columns.length} className="px-3 py-10 text-center text-xs text-slate-400">
              Aucune donnée disponible — connecter la source métier.
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default async function DashboardV4Page() {
  const [sales, userDirectory] = await Promise.all([getPaidInvoiceSalesSummary(), getAdminRecentUsers()]);
  const income = sales ? usdFormatter.format(Number(sales.yearCents) / 100) : "—";
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs text-slate-400">Dashboard / Version 4</p>
          <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">Version 4</h1>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Activity size={14} aria-hidden="true" /> Référence Gull HTML
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={CircleDollarSign} label="Income" value={income} sourceLabel={sales ? `Factures payées · ${sales.year}` : "Source de factures indisponible"} />
        <Stat icon={BadgeCheck} label="Approve" />
        <Stat icon={ArrowLeftRight} label="Transaction" />
        <Stat icon={ShoppingCart} label="Sales" />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="Finance Summary" className="xl:col-span-2">
          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-slate-500">Final Commission Revenue</p>
              <p className="mt-1 text-xl font-semibold text-slate-700">—</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">Date</p>
              <p className="mt-1 text-xl font-semibold text-slate-700">—</p>
            </div>
          </div>
          <Placeholder label="Synthèse financière" height="h-40" />
        </Panel>
        <Panel title="Sales by Countries">
          <Placeholder label="Répartition des ventes par pays" height="h-[250px]" />
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="Exclusive datatable plugin" className="xl:col-span-2">
          <EmptyTable
            label="Tableau des entreprises"
            columns={["#", "Company", "Date", "Status", "Managed By", "Actions"]}
          />
        </Panel>
        <Panel title="Users">
          <div className="mb-4 flex gap-2 text-xs text-slate-500">
            <span className="rounded-sm bg-violet-50 px-3 py-2 font-medium text-violet-800">Today</span>
            <span className="rounded-sm bg-slate-50 px-3 py-2">Month</span>
          </div>
          <Placeholder label="Aucun utilisateur à afficher" height="h-44" />
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Card Information">
          <div className="rounded-md bg-slate-50 p-5">
            <p className="text-sm font-medium text-slate-600">Aucune donnée de carte disponible</p>
            <p className="mt-2 text-xs leading-5 text-slate-500">
              Les champs de paiement Gull sont exclus : aucune information personnelle ou bancaire n’est
              collectée ou transmise par cette page.
            </p>
          </div>
        </Panel>
        <Panel title="Sales Stats">
          <PaidInvoiceSalesChart sales={sales} heightClass="h-40" />
        </Panel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="New Users">
          <AdminRecentUsersTable directory={userDirectory} />
        </Panel>
        <Panel title="Sales">
          <EmptyTable
            label="Ventes"
            columns={["#", "Product", "Date", "Price", "Status", "Action"]}
          />
        </Panel>
      </div>

      <footer className="flex flex-col gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400 sm:flex-row sm:justify-between">
        <span>LIBRARY · Migration Gull HTML V4</span>
        <span>Structure sans données de démonstration</span>
      </footer>
    </div>
  );
}
