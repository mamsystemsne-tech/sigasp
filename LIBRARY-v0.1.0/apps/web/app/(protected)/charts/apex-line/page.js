import { Activity, ChartNoAxesCombined } from "lucide-react";
import { ProductCreationTrendChart } from "@/components/charts/ProductCreationTrendChart";
import { ProductCreationBrushChart } from "@/components/charts/ProductCreationBrushChart";
import { InvoiceSalesLineChart } from "@/components/charts/InvoiceSalesLineChart";
import { InvoiceSalesZoomChart } from "@/components/charts/InvoiceSalesZoomChart";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";
import { getSixMonthInvoiceSales } from "@/lib/charts/six-month-invoice-sales-data";
import { getOwnedProductCreationTrend } from "@/lib/products/data";

export const metadata = { title: "Graphiques linéaires" };

const charts = [
  "Basic line chart · Product Trends by Month",
  "Line with data label · Average High & Low Temperature",
  "Zoomable timeseries chart · Stock Price Movement",
  "Gradient line chart · Social Media",
  "Real-time line chart · Dynamic Updating Chart",
  "Dashed line chart · Page Statistics",
  "Brush line chart",
  "Dashed line chart",
];
charts[0] = "Paid invoices by month · Gull basic line adaptation";
charts[1] = "Product additions by month · Gull line with data labels adaptation";
charts[2] = "Paid invoice zoom · Gull zoomable time-series adaptation";
charts[6] = "Product creation range · Gull brush-line adaptation";

function ChartPanel({ title, index, sales, productTrend, sixMonthSales }) {
  const headingId = `apex-line-chart-${index + 1}`;
  return (
    <section aria-labelledby={headingId} className="min-w-0 overflow-hidden rounded-md border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.035)]">
      <header className="min-h-14 border-b border-slate-100 px-5 py-4">
        <h2 id={headingId} className="text-[15px] font-semibold text-slate-700">{title}</h2>
      </header>
      {index === 0 ? <div className="p-4 sm:p-5">
        <p className="mb-3 text-xs leading-5 text-slate-500">Courbe des factures payées du compte; la tendance du catalogue apparaît séparément.</p>
        <InvoiceSalesLineChart sales={sales} />
      </div> : index === 1 ? <div className="p-4 sm:p-5">
        <p className="mb-3 text-xs leading-5 text-slate-500">Nombre de produits enregistrés dans le catalogue du compte, d’après leur date de création.</p>
        <ProductCreationTrendChart trend={productTrend} />
      </div> : index === 2 ? <div className="p-4 sm:p-5">
        <p className="mb-3 text-xs leading-5 text-slate-500">Factures payées du compte : six derniers mois glissants ou année en cours.</p>
        <InvoiceSalesZoomChart sales={sales} sixMonthSales={sixMonthSales} />
      </div> : index === 6 ? <div className="p-4 sm:p-5">
        <p className="mb-3 text-xs leading-5 text-slate-500">Choisissez au clavier le début et la fin de la période de créations produit affichée.</p>
        <ProductCreationBrushChart trend={productTrend} />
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

export default async function ApexLineChartsPage() {
  const [sales, productTrend, sixMonthSales] = await Promise.all([getPaidInvoiceSalesSummary(), getOwnedProductCreationTrend(), getSixMonthInvoiceSales()]);
  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Graphiques / ApexCharts</p>
          <h1 className="mt-1 text-[26px] font-normal tracking-tight text-slate-700">ApexCharts</h1>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-sm border border-violet-100 bg-violet-50 px-3 py-2 text-xs font-medium text-violet-800">
          <Activity aria-hidden="true" size={14} /> Référence Gull HTML
        </span>
      </header>

      <div className="grid min-w-0 gap-5 lg:grid-cols-2">
        {charts.map((title, index) => <ChartPanel key={`${index}-${title}`} index={index} title={title} sales={sales} productTrend={productTrend} sixMonthSales={sixMonthSales} />)}
      </div>

      <footer className="border-t border-slate-200 pt-4 text-xs text-slate-400">
        LIBRARY · Structure Gull adaptée ; sources et interactions de graphiques en attente de données métier.
      </footer>
    </div>
  );
}
