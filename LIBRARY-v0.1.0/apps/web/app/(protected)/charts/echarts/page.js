import { LegacyChartPage } from "@/components/charts/LegacyChartPage";
import { otherChartPages } from "@/lib/charts/other-chart-pages";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";
import { getOwnedInvoiceStatusByMonth } from "@/lib/charts/invoice-status-data";
import { getOwnedPaidInvoiceBubbles } from "@/lib/charts/invoice-bubble-data";
import { getSixMonthInvoiceSales } from "@/lib/charts/six-month-invoice-sales-data";

export const metadata = { title: otherChartPages.echarts.title };
export default async function EChartsPage() {
  const [annualSales, echartStatusSummary, echartInvoiceBubbles, echartSixMonthSales] = await Promise.all([getPaidInvoiceSalesSummary(), getOwnedInvoiceStatusByMonth(), getOwnedPaidInvoiceBubbles(), getSixMonthInvoiceSales()]);
  return <LegacyChartPage config={otherChartPages.echarts} annualSales={annualSales} echartStatusSummary={echartStatusSummary} echartInvoiceBubbles={echartInvoiceBubbles} echartSixMonthSales={echartSixMonthSales} />;
}
