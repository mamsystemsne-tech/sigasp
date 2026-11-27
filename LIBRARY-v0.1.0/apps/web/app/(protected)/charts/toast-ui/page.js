import { LegacyChartPage } from "@/components/charts/LegacyChartPage";
import { otherChartPages } from "@/lib/charts/other-chart-pages";
import { getPaidInvoiceSalesSummary } from "@/lib/dashboard/v1-data";

export const metadata = { title: otherChartPages["toast-ui"].title };
export default async function ToastUiChartPage() {
  const simpleSales = await getPaidInvoiceSalesSummary();
  return <LegacyChartPage config={otherChartPages["toast-ui"]} simpleSales={simpleSales} />;
}
