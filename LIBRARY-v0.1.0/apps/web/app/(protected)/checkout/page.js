import { CheckoutReview } from "@/components/products/CheckoutReview";
import { getOwnedCartItems } from "@/lib/products/cart-data";

export const metadata = { title: "Commande" };

export default async function CheckoutPage() {
  const cart = await getOwnedCartItems();
  return <CheckoutReview items={cart?.items ?? []} />;
}
