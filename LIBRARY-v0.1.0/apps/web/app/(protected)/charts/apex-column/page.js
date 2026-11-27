import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";
import { getOwnedInvoiceStatusByMonth } from "@/lib/charts/invoice-status-data";

export const metadata = { title: apexChartPages.column.title };
export default async function ApexColumnChartsPage() {
  const sales = await getPaidInvoiceSalesSummary();
  const invoiceStatusByMonth = await getOwnedInvoiceStatusByMonth();
  return <ApexChartPage config={apexChartPages.column} sales={sales} invoiceSalesVariant="column" invoiceStatusByMonth={invoiceStatusByMonth} invoiceStatusByMonthPanelIndices={[1, 2, 4]} invoiceStatusVariants={{ 1: "labels", 2: "stacked", 4: "distributed" }} />;
}
