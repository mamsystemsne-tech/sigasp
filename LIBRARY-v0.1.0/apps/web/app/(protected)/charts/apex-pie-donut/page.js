import { ApexChartPage } from "@/components/charts/ApexChartPage";
import { apexChartPages } from "@/lib/charts/apex-chart-pages";
import { getOwnedInvoiceStatusByMonth } from "@/lib/charts/invoice-status-data";
import { getOwnedProductCategorySummary } from "@/lib/products/data";

export const metadata = { title: apexChartPages["pie-donut"].title };
export default async function ApexPieDonutChartsPage() {
  const [invoiceStatusPie, productCategorySummary] = await Promise.all([getOwnedInvoiceStatusByMonth(), getOwnedProductCategorySummary()]);
  return <ApexChartPage config={apexChartPages["pie-donut"]} invoiceStatusPie={invoiceStatusPie} invoiceStatusPiePanelIndex={0} invoiceStatusDonutPanelIndex={1} productCategorySummary={productCategorySummary} productCategoryPanelIndices={[2, 3, 4]} />;
}
