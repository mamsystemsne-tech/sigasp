import { Activity, ChartNoAxesCombined } from "lucide-react";
import { InvoiceStatusRadarChart } from "@/components/charts/InvoiceStatusRadarChart";
import { InvoiceQuarterlyStatusRadarChart } from "@/components/charts/InvoiceQuarterlyStatusRadarChart";
import { QuarterlyInvoiceSalesRadarChart } from "@/components/charts/QuarterlyInvoiceSalesRadarChart";
import { getOwnedInvoiceStatusByMonth } from "@/lib/charts/invoice-status-data";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";

export const metadata = { title: "Graphiques radar" };

const charts = [
  "Basic Radar Chart",
  "Radar – Multiple Series",
  "Radar with Polygon-fill",
];

function RadarPanel({ title, index, invoiceStatuses, invoiceSales }) {
  const headingId = `apex-radar-chart-${index + 1}`;

  return (
    <section aria-labelledby={headingId} className="min-w-0 overflow-hidden rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <header className="min-h-14 border-b border-slate-100 px-5 py-4">
        <h2 id={headingId} className="text-[15px] font-semibold text-slate-700">{title}</h2>
      </header>
      {index === 0 ? <div className="p-4 sm:p-5">
        <p className="mb-3 text-xs leading-5 text-slate-500">Comparaison annuelle des nombres de factures du compte par statut.</p>
        <InvoiceStatusRadarChart summary={invoiceStatuses} />
      </div> : index === 1 ? <div className="p-4 sm:p-5">
        <p className="mb-3 text-xs leading-5 text-slate-500">Comparaison multi-séries des factures par statut et trimestre.</p>
        <InvoiceQuarterlyStatusRadarChart summary={invoiceStatuses} />
      </div> : index === 2 ? <div className="p-4 sm:p-5">
        <p className="mb-3 text-xs leading-5 text-slate-500">Montants des factures payées par trimestre, en USD.</p>
        <QuarterlyInvoiceSalesRadarChart summary={invoiceSales} />
      </div> : <div className="p-4 sm:p-5">
        <div className="flex min-h-[250px] flex-col items-center justify-center rounded-sm bg-slate-50 px-4 py-8 text-center sm:min-h-[300px]">
          <ChartNoAxesCombined aria-hidden="true" className="text-violet-200" size={32} strokeWidth={1.5} />
          <p className="mt-3 text-sm font-medium text-slate-600">Aucune série disponible</p>
          <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
            Connecter une source de données pour afficher ce graphique. Les séries de démonstration Gull ne sont pas présentées comme des données réelles.
          </p>
        </div>
      </div>}
    </section>
  );
}

export default async function ApexRadarChartsPage() {
  const [invoiceStatuses, invoiceSales] = await Promise.all([getOwnedInvoiceStatusByMonth(), getPaidInvoiceSalesSummary()]);
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Graphiques / ApexCharts</p>
          <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">ApexCharts · Radar</h1>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Activity aria-hidden="true" size={14} /> Référence Gull HTML
        </span>
      </header>

      <div className="grid min-w-0 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {charts.map((title, index) => <RadarPanel key={title} index={index} title={title} invoiceStatuses={invoiceStatuses} invoiceSales={invoiceSales} />)}
      </div>

      <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">
        LIBRARY · Trois variantes reliées aux factures du compte connecté; les valeurs aléatoires et le bouton Update de démonstration Gull sont exclus.
      </footer>
    </div>
  );
}
