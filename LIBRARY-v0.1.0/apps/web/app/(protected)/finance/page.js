import { FinanceDashboard } from "@/components/finance/FinanceDashboard";
import { getOwnedInvoiceFinanceSummary } from "@/lib/finance/data";

export const metadata = { title: "Finance & comptabilité | LIBRARY" };

export default async function FinancePage() {
  const summary = await getOwnedInvoiceFinanceSummary();
  return <FinanceDashboard summary={summary} />;
}
