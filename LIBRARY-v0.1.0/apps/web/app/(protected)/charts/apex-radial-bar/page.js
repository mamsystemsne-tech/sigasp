import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getOwnedInvoiceStatusByMonth } from "@/lib/charts/invoice-status-data";

export const metadata = { title: apexChartPages["radial-bar"].title };
export default async function ApexRadialBarChartsPage() {
  const invoicePaidShare = await getOwnedInvoiceStatusByMonth();
  return <ApexChartPage config={apexChartPages["radial-bar"]} invoicePaidShare={invoicePaidShare} invoiceStatusMultiRadial={invoicePaidShare} invoicePaidShareAnglePanelIndex={2} invoicePaidShareGradientPanelIndex={3} invoicePaidShareGaugePanelIndex={5} invoicePaidShareHalfGaugePanelIndex={6} />;
}
