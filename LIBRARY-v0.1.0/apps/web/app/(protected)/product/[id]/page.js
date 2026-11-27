import { notFound } from "next/navigation";
import { ProductDetailView } from "@/components/products/ProductDetailView";
import { getOwnedProduct } from "@/lib/products/data";

export default async function ProductDetailPage({ params }) {
  const { id } = await params;
  const product = await getOwnedProduct(id);
  if (!product) notFound();
  return <ProductDetailView product={product} />;
}
