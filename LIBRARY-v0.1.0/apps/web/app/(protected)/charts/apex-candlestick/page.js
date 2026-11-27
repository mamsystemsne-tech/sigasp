import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getOwnedInvoiceCandlesticks } from "@/lib/charts/invoice-candlestick-data";

export const metadata = { title: apexChartPages.candlestick.title };
export default async function ApexCandlestickChartsPage() {
  const invoiceCandlesticks = await getOwnedInvoiceCandlesticks();
  return <ApexChartPage config={apexChartPages.candlestick} invoiceCandlesticks={invoiceCandlesticks} />;
}
