import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";
import { getOwnedInvoiceStatusByMonth } from "@/lib/charts/invoice-status-data";

export const metadata = { title: apexChartPages.mix.title };
export default async function ApexMixChartsPage() {
  const now = new Date();
  const [sales, invoiceStatusByMonth] = await Promise.all([getPaidInvoiceSalesSummary(now), getOwnedInvoiceStatusByMonth(now)]);
  return <ApexChartPage config={apexChartPages.mix} sales={sales} invoiceStatusByMonth={invoiceStatusByMonth} invoiceMixPanelIndices={[0, 1, 2, 3]} invoiceMixVariants={{ 0: "line-column", 1: "multiple-y", 2: "line-area", 3: "line-column-area" }} invoiceMixPanelTitles={{ 0: "Ligne et colonnes · ventes payées", 1: "Plusieurs axes · volumes et montants", 2: "Ligne et aire · factures et ventes", 3: "Ligne, colonnes et aire · synthèse mensuelle" }} />;
}
