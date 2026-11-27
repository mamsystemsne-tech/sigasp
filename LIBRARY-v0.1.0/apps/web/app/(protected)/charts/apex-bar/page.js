import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getOwnedInvoiceStatusByMonth } from "@/lib/charts/invoice-status-data";

export const metadata = { title: apexChartPages.bar.title };
export default async function ApexBarChartsPage() {
  const invoiceStatusByMonth = await getOwnedInvoiceStatusByMonth();
  return <ApexChartPage config={apexChartPages.bar} invoiceStatusByMonth={invoiceStatusByMonth} invoiceStatusByMonthPanelIndices={[0, 1, 2, 4, 5]} />;
}
