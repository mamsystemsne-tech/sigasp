import { InvoiceDetailPage } from '@/features/invoice/InvoicePages';

export default async function Page({ params }) {
  const { id } = await params;
  return <InvoiceDetailPage id={id} />;
}
