import { Activity, ChartNoAxesCombined } from "lucide-react";
import { InvoiceSalesLineChart } from "@/components/charts/InvoiceSalesLineChart";
import { InvoiceStatusStackedColumnChart } from "@/components/charts/InvoiceStatusStackedColumnChart";
import { InvoiceSalesSparkline } from "@/components/charts/InvoiceSalesSparkline";
import { InvoiceStatusPieChart } from "@/components/charts/InvoiceStatusPieChart";
import { InvoicePaidShareRadialChart } from "@/components/charts/InvoicePaidShareRadialChart";
import { InvoiceStatusMultiRadialChart } from "@/components/charts/InvoiceStatusMultiRadialChart";
import { PaidInvoiceBubbleChart } from "@/components/charts/PaidInvoiceBubbleChart";
import { PaidInvoiceScatterChart } from "@/components/charts/PaidInvoiceScatterChart";
import { ProductCategoryPieChart } from "@/components/charts/ProductCategoryPieChart";
import { InvoiceStatusStackedAreaChart } from "@/components/charts/InvoiceStatusStackedAreaChart";
import { InvoiceMixChart } from "@/components/charts/InvoiceMixChart";
import { InvoiceCandlestickChart } from "@/components/charts/InvoiceCandlestickChart";

export function ApexChartPage({ config, sales, invoiceSalesVariant, invoiceSalesPanelIndex = 0, invoiceSalesPanelIndices = [], invoiceSalesVariants = {}, invoiceSalesPanelTitles = {}, invoiceStatusByMonth, invoiceStatusByMonthPanelIndices = [0], invoiceStatusVariants = {}, invoiceStatusAreaPanelIndices = [], invoiceMixPanelIndices = [], invoiceMixVariants = {}, invoiceMixPanelTitles = {}, invoiceStatusPie, invoiceStatusPiePanelIndex = 0, invoiceStatusDonutPanelIndex = null, productCategorySummary, productCategoryPanelIndices = [], invoicePaidShare, invoicePaidShareAnglePanelIndex = null, invoicePaidShareGradientPanelIndex = null, invoicePaidShareGaugePanelIndex = null, invoicePaidShareHalfGaugePanelIndex = null, invoiceStatusMultiRadial, invoiceStatusMultiRadialPanelIndex = 1, invoiceBubbles, invoiceBubblePanelIndices = [], invoiceScatter, invoiceScatterPanelIndex = 0, invoiceScatterPanelIndices = [], invoiceScatterVariants = {}, invoiceScatterPanelTitles = {}, invoiceCandlesticks }) {
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Graphiques / ApexCharts</p>
          <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">{config.title}</h1>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Activity aria-hidden="true" size={14} /> Référence Gull HTML
        </span>
      </header>

      <div className={`grid min-w-0 gap-5 ${config.columns}`}>
        {config.panels.map((title, index) => {
          const headingId = `apex-chart-${index + 1}`;
          const resolvedSalesVariant = invoiceSalesVariants[index] ?? invoiceSalesVariant;
          const hasInvoiceSales = (index === invoiceSalesPanelIndex || invoiceSalesPanelIndices.includes(index)) && resolvedSalesVariant;
          const hasInvoiceStatus = invoiceStatusByMonthPanelIndices.includes(index) && invoiceStatusByMonth;
          const hasInvoiceStatusArea = invoiceStatusAreaPanelIndices.includes(index) && invoiceStatusByMonth;
          const invoiceMixVariant = invoiceMixVariants[index];
          const hasInvoiceMix = invoiceMixPanelIndices.includes(index) && invoiceMixVariant && sales && invoiceStatusByMonth;
          const invoiceStatusVariant = invoiceStatusVariants[index] ?? { 0: "simple", 1: "grouped", 2: "stacked", 4: "labels", 5: "patterned" }[index] ?? "stacked";
          const hasInvoiceStatusPie = index === invoiceStatusPiePanelIndex && invoiceStatusPie;
          const hasInvoiceStatusDonut = index === invoiceStatusDonutPanelIndex && invoiceStatusPie;
          const hasProductCategory = productCategoryPanelIndices.includes(index) && productCategorySummary;
          const hasInvoicePaidShare = (index === 0 || index === invoicePaidShareAnglePanelIndex || index === invoicePaidShareGradientPanelIndex || index === invoicePaidShareGaugePanelIndex || index === invoicePaidShareHalfGaugePanelIndex) && invoicePaidShare;
          const hasInvoiceStatusMultiRadial = index === invoiceStatusMultiRadialPanelIndex && invoiceStatusMultiRadial;
          const hasInvoiceBubbles = (index === 0 || invoiceBubblePanelIndices.includes(index)) && invoiceBubbles;
          const hasInvoiceScatter = (index === invoiceScatterPanelIndex || invoiceScatterPanelIndices.includes(index)) && invoiceScatter;
          const hasInvoiceCandlesticks = index === 0 && invoiceCandlesticks;
          return (
            <section aria-labelledby={headingId} className="min-w-0 overflow-hidden rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]" key={headingId}>
              <header className="min-h-14 border-b border-slate-100 px-5 py-4">
                <h2 className="text-[15px] font-semibold text-slate-700" id={headingId}>{hasInvoiceMix ? invoiceMixPanelTitles[index] ?? title : hasInvoiceSales ? invoiceSalesPanelTitles[index] ?? "Ventes payées par mois" : hasInvoiceScatter ? invoiceScatterPanelTitles[index] ?? title : hasInvoiceStatus ? "Nombre de factures par statut" : title}</h2>
              </header>
              {hasInvoiceCandlesticks ? <div className="p-4 sm:p-5"><InvoiceCandlestickChart summary={invoiceCandlesticks} /></div> : hasInvoiceMix ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Montants de factures payées et volumes de factures du compte connecté, regroupés par mois UTC.</p>
                <InvoiceMixChart sales={sales} invoiceStatusByMonth={invoiceStatusByMonth} variant={invoiceMixVariant} />
              </div> : hasInvoiceSales ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Factures du compte connecté, regroupées par date d’émission. Les sources métier des autres graphiques restent à connecter.</p>
                {resolvedSalesVariant === "sparkline" ? <InvoiceSalesSparkline sales={sales} /> : <InvoiceSalesLineChart sales={sales} variant={resolvedSalesVariant} />}
              </div> : hasInvoiceStatusArea ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Factures du compte connecté, empilées par statut et par mois UTC.</p>
                <InvoiceStatusStackedAreaChart summary={invoiceStatusByMonth} />
              </div> : hasInvoiceStatus ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Factures du compte connecté, regroupées par mois d’émission et statut.</p>
                <InvoiceStatusStackedColumnChart summary={invoiceStatusByMonth} variant={invoiceStatusVariant} idPrefix={`apex-bar-${index}`} />
              </div> : hasInvoiceStatusPie || hasInvoiceStatusDonut ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Répartition annuelle des factures du compte connecté selon leur statut.</p>
                <InvoiceStatusPieChart summary={invoiceStatusPie} variant={hasInvoiceStatusDonut ? "donut" : "pie"} />
              </div> : hasProductCategory ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Répartition du catalogue du compte par catégorie.</p>
                <ProductCategoryPieChart summary={productCategorySummary} variant={index === 2 ? "monochrome" : index === 3 ? "gradient-donut" : "pattern-donut"} />
              </div> : hasInvoicePaidShare ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Part des factures émises cette année dont le statut actuel est payé.</p>
                <InvoicePaidShareRadialChart summary={invoicePaidShare} variant={index === invoicePaidShareAnglePanelIndex ? "angle" : index === invoicePaidShareGradientPanelIndex ? "gradient" : index === invoicePaidShareGaugePanelIndex ? "gauge" : index === invoicePaidShareHalfGaugePanelIndex ? "half" : "circle"} />
              </div> : hasInvoiceStatusMultiRadial ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Répartition des factures émises cette année selon leur statut actuel.</p>
                <InvoiceStatusMultiRadialChart summary={invoiceStatusMultiRadial} />
              </div> : hasInvoiceBubbles ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Date d’émission, montant payé agrégé par jour et taille liée au nombre de factures.</p>
                <PaidInvoiceBubbleChart summary={invoiceBubbles} variant={index === 1 ? "gradient" : "simple"} />
              </div> : hasInvoiceScatter ? <div className="p-4 sm:p-5">
                <p className="mb-3 text-xs leading-5 text-slate-500">Chaque point représente une facture payée; les noms de clients ne sont pas affichés.</p>
                <PaidInvoiceScatterChart summary={invoiceScatter} sales={sales} variant={invoiceScatterVariants[index] ?? "datetime"} />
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
        {invoiceCandlesticks ? "LIBRARY · Données du compte connecté." : "LIBRARY · Structure Gull adaptée ; source métier en attente."}
      </footer>
    </div>
  );
}
