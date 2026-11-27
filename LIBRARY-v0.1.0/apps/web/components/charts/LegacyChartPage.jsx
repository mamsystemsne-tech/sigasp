import { ChartNoAxesCombined } from "lucide-react";
import { InvoiceSalesSixMonthChart } from "@/components/charts/InvoiceSalesSixMonthChart";
import { InvoiceSalesLineChart } from "@/components/charts/InvoiceSalesLineChart";
import { InvoiceSalesCountRevenueChart } from "@/components/charts/InvoiceSalesCountRevenueChart";
import { InvoiceStatusStackedColumnChart } from "@/components/charts/InvoiceStatusStackedColumnChart";
import { InvoiceSalesHorizontalBarChart } from "@/components/charts/InvoiceSalesHorizontalBarChart";
import { InvoiceStatusCountPaidSalesChart } from "@/components/charts/InvoiceStatusCountPaidSalesChart";
import { InvoiceQuarterlyStatusRadarChart } from "@/components/charts/InvoiceQuarterlyStatusRadarChart";
import { InvoiceStatusPieChart } from "@/components/charts/InvoiceStatusPieChart";
import { InvoiceStatusPolarAreaChart } from "@/components/charts/InvoiceStatusPolarAreaChart";
import { InvoiceStatusMonthlyLineChart } from "@/components/charts/InvoiceStatusMonthlyLineChart";
import { InvoicePaidShareRadialChart } from "@/components/charts/InvoicePaidShareRadialChart";
import { PaidInvoiceBubbleChart } from "@/components/charts/PaidInvoiceBubbleChart";
import { InvoiceStatusStackedAreaChart } from "@/components/charts/InvoiceStatusStackedAreaChart";
import { InvoiceSalesZoomChart } from "@/components/charts/InvoiceSalesZoomChart";

export function LegacyChartPage({ config, sixMonthSales, sixMonthCountRevenue, invoiceStatusByMonth, chartJsAnnualSales, chartJsStatusSummary, annualSales, simpleSales, echartStatusSummary, echartInvoiceBubbles, echartSixMonthSales }) {
  return (
    <div className="space-y-6">
      <header className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-400">Graphiques / {config.library}</p>
        <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">{config.title}</h1>
      </header>
      <div className={`grid min-w-0 gap-5 ${config.columns}`}>
        {config.panels.map((title, index) => {
          const headingId = `legacy-chart-${index + 1}`;
          return (
            <section aria-labelledby={headingId} className="min-w-0 overflow-hidden rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]" key={headingId}>
              <header className="min-h-14 border-b border-slate-100 px-5 py-4">
                <h2 className="text-[15px] font-semibold text-slate-700" id={headingId}>{title}</h2>
              </header>
              {config.library === "Chart.js" && index === 0 && sixMonthSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Adaptation du graphique de ventes Gull à partir des factures payées du compte connecté.</p>
                <InvoiceSalesSixMonthChart data={sixMonthSales} />
              </div> : config.library === "Chart.js" && index === 1 && sixMonthCountRevenue ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Nombre de factures et montants payes du compte connecte, par mois sur six mois.</p>
                <InvoiceSalesCountRevenueChart data={sixMonthCountRevenue} />
              </div> : config.library === "Chart.js" && index === 2 && invoiceStatusByMonth ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Factures émises cette année par mois et par statut.</p>
                <InvoiceStatusStackedColumnChart summary={invoiceStatusByMonth} variant="grouped" />
              </div> : config.library === "Chart.js" && index === 3 && chartJsAnnualSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Montant mensuel des factures payées du compte connecté.</p>
                <InvoiceSalesLineChart sales={chartJsAnnualSales} variant="column" />
              </div> : config.library === "Chart.js" && index === 4 && chartJsAnnualSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Montants des factures payées par mois; nombres de factures également accessibles.</p>
                <InvoiceSalesHorizontalBarChart sales={chartJsAnnualSales} />
              </div> : config.library === "Chart.js" && index === 5 && chartJsAnnualSales && chartJsStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Nombre total de factures émises et montant payé, par mois.</p>
                <InvoiceStatusCountPaidSalesChart statusSummary={chartJsStatusSummary} sales={chartJsAnnualSales} />
              </div> : config.library === "Chart.js" && index === 6 && chartJsStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Comparaison des factures par statut et trimestre.</p>
                <InvoiceQuarterlyStatusRadarChart summary={chartJsStatusSummary} />
              </div> : config.library === "Chart.js" && index === 7 && chartJsStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Répartition des factures émises cette année par statut actuel.</p>
                <InvoiceStatusPieChart summary={chartJsStatusSummary} variant="donut" />
              </div> : config.library === "Chart.js" && index === 8 && chartJsStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Nombre annuel de factures par statut actuel.</p>
                <InvoiceStatusPieChart summary={chartJsStatusSummary} />
              </div> : config.library === "Chart.js" && index === 9 && chartJsStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Rayon proportionnel au nombre de factures de chaque statut.</p>
                <InvoiceStatusPolarAreaChart summary={chartJsStatusSummary} />
              </div> : config.library === "ECharts" && index === 2 && annualSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Montants payés des factures par mois cette année.</p>
                <InvoiceSalesLineChart sales={annualSales} />
              </div> : config.library === "ECharts" && index === 3 && echartStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Évolution des nombres de factures par statut.</p>
                <InvoiceStatusMonthlyLineChart summary={echartStatusSummary} />
              </div> : config.library === "ECharts" && index === 4 && annualSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Montants USD payés par mois.</p>
                <InvoiceSalesLineChart sales={annualSales} variant="column" />
              </div> : config.library === "ECharts" && index === 5 && echartStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Barres groupées par statut et mois.</p>
                <InvoiceStatusStackedColumnChart summary={echartStatusSummary} variant="grouped" />
              </div> : config.library === "ECharts" && index === 6 && annualSales && echartStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Nombre de factures émises et montant payé par mois.</p>
                <InvoiceStatusCountPaidSalesChart statusSummary={echartStatusSummary} sales={annualSales} />
              </div> : config.library === "ECharts" && index === 7 && annualSales && echartSixMonthSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Choisissez une fenêtre de six ou douze mois pour explorer les montants payés.</p>
                <InvoiceSalesZoomChart sales={annualSales} sixMonthSales={echartSixMonthSales} />
              </div> : config.library === "ECharts" && index === 8 && echartStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Répartition annuelle des factures par statut.</p>
                <InvoiceStatusPieChart summary={echartStatusSummary} variant="donut" />
              </div> : config.library === "ECharts" && index === 9 && echartStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Part des factures émises cette année qui sont actuellement payées.</p>
                <InvoicePaidShareRadialChart summary={echartStatusSummary} />
              </div> : config.library === "ECharts" && index === 11 && echartStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Nombres mensuels de factures empilés par statut.</p>
                <InvoiceStatusStackedAreaChart summary={echartStatusSummary} />
              </div> : config.library === "ECharts" && index === 10 && annualSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Aire des montants mensuels payés.</p>
                <InvoiceSalesLineChart sales={annualSales} variant="area" />
              </div> : config.library === "ECharts" && index === 13 && annualSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Aire pleine des montants mensuels payés.</p>
                <InvoiceSalesLineChart sales={annualSales} variant="area-full" />
              </div> : config.library === "ECharts" && index === 14 && echartStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Répartition des nombres de factures par statut actuel.</p>
                <InvoiceStatusPieChart summary={echartStatusSummary} />
              </div> : config.library === "ECharts" && index === 15 && echartStatusSummary ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Secteurs polaires par statut; le rayon suit le nombre de factures.</p>
                <InvoiceStatusPolarAreaChart summary={echartStatusSummary} />
              </div> : config.library === "ECharts" && index === 16 && echartInvoiceBubbles ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Montant payé agrégé par date; le rayon indique le nombre de factures.</p>
                <PaidInvoiceBubbleChart summary={echartInvoiceBubbles} />
              </div> : config.library === "ECharts" && index === 0 && annualSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Adaptation du graphique annuel Gull à partir des factures payées du compte connecté.</p>
                <InvoiceSalesLineChart sales={annualSales} variant="column" />
              </div> : config.library === "Toast UI Chart" && index === 0 && simpleSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Adaptation du graphique en barres Gull à partir des factures payées du compte connecté.</p>
                <InvoiceSalesLineChart sales={simpleSales} variant="column" />
              </div> : <div className="p-4 sm:p-5">
                <div className="flex min-h-[220px] flex-col items-center justify-center rounded-sm bg-slate-50 px-4 py-8 text-center sm:min-h-[300px]" role="status">
                  <ChartNoAxesCombined aria-hidden="true" className="text-violet-200" size={32} strokeWidth={1.5} />
                  <p className="mt-3 text-sm font-medium text-slate-600">Aucune série disponible</p>
                  <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
                    Connecter une source de données pour afficher ce graphique. Les valeurs de démonstration Gull ne sont pas présentées comme des données réelles.
                  </p>
                </div>
              </div>}
            </section>
          );
        })}
      </div>
      <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">
        LIBRARY · Structure Gull adaptée ; source métier en attente.
      </footer>
    </div>
  );
}
