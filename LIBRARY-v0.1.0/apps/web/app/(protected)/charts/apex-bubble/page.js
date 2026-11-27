import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getOwnedPaidInvoiceBubbles } from "@/lib/charts/invoice-bubble-data";

export const metadata = { title: apexChartPages.bubble.title };
export default async function ApexBubbleChartsPage() {
  const invoiceBubbles = await getOwnedPaidInvoiceBubbles();
  return <ApexChartPage config={apexChartPages.bubble} invoiceBubbles={invoiceBubbles} invoiceBubblePanelIndices={[0, 1]} />;
}
