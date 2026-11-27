import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";

export const metadata = { title: apexChartPages.sparkline.title };
export default async function ApexSparklineChartsPage() {
  const sales = await getPaidInvoiceSalesSummary();
  return <ApexChartPage config={apexChartPages.sparkline} sales={sales} invoiceSalesVariant="sparkline" />;
}
