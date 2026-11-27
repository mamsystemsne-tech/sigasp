import { ProductCatalogPage } from "@/components/products/ProductCatalogPage";
import { getOwnedProducts } from "@/lib/products/data";

export default async function ProductsPage() {
  const products = await getOwnedProducts();
  return <ProductCatalogPage products={products} />;
}
