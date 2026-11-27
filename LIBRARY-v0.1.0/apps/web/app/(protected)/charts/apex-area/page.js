import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";
import { getOwnedInvoiceStatusByMonth } from "@/lib/charts/invoice-status-data";

export const metadata = { title: apexChartPages.area.title };
export default async function ApexAreaChartsPage() {
  const [sales, invoiceStatusByMonth] = await Promise.all([getPaidInvoiceSalesSummary(), getOwnedInvoiceStatusByMonth()]);
  return <ApexChartPage config={apexChartPages.area} sales={sales} invoiceSalesVariant="area" invoiceSalesPanelIndices={[1, 2]} invoiceSalesVariants={{ 1: "area-spline", 2: "area-timeline" }} invoiceSalesPanelTitles={{ 1: "Ventes payées par mois · courbe spline", 2: "Chronologie des ventes payées par mois" }} invoiceStatusByMonth={invoiceStatusByMonth} invoiceStatusAreaPanelIndices={[4]} />;
}
