import { InvoiceDetailPage } from "@/components/invoices/InvoiceDetailPage";

export const metadata = { title: "Détail de la facture" };

export default async function InvoiceDetailRoute({ params }) {
  const { id } = await params;
  return <InvoiceDetailPage id={id} />;
}
