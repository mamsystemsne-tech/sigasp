import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getOwnedPaidInvoiceScatter } from "@/lib/charts/invoice-scatter-data";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";

export const metadata = { title: apexChartPages.scatter.title };
export default async function ApexScatterChartsPage() {
  const now = new Date();
  const [invoiceScatter, sales] = await Promise.all([getOwnedPaidInvoiceScatter(now), getPaidInvoiceSalesSummary(now)]);
  return <ApexChartPage config={apexChartPages.scatter} invoiceScatter={invoiceScatter} invoiceScatterPanelIndices={[0, 1]} invoiceScatterVariants={{ 0: "volume-revenue", 1: "datetime" }} invoiceScatterPanelTitles={{ 0: "Volume des paiements et montant mensuel", 1: "Montant des factures selon la date" }} sales={sales} />;
}
