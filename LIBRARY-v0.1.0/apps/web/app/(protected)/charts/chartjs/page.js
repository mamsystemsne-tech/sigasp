import { LegacyChartPage } from "@/components/charts/LegacyChartPage";
import { otherChartPages } from "@/lib/charts/other-chart-pages";
import { getSixMonthInvoiceSales } from "@/lib/charts/six-month-invoice-sales-data";
import { getOwnedInvoiceStatusByMonth } from "@/lib/charts/invoice-status-data";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";

export const metadata = { title: otherChartPages.chartjs.title };
export default async function ChartJsPage() {
  const [sixMonthSales, invoiceStatusByMonth, chartJsAnnualSales] = await Promise.all([getSixMonthInvoiceSales(), getOwnedInvoiceStatusByMonth(), getPaidInvoiceSalesSummary()]);
  return <LegacyChartPage config={otherChartPages.chartjs} sixMonthSales={sixMonthSales} sixMonthCountRevenue={sixMonthSales} invoiceStatusByMonth={invoiceStatusByMonth} chartJsAnnualSales={chartJsAnnualSales} chartJsStatusSummary={invoiceStatusByMonth} />;
}
