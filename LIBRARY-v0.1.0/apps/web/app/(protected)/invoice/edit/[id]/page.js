import { redirect } from "next/navigation";

export default async function InvoiceEditAliasRoute({ params }) {
  const { id } = await params;
  redirect(`/invoice/${encodeURIComponent(id)}`);
}
