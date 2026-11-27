import { NextResponse } from "next/server";
import { z } from "zod";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { cartItemAddSchema } from "@/lib/products/cart-validation";
import { addOwnedProductToCart, getOwnedCartItems } from "@/lib/products/cart-data";

const noStore = { "Cache-Control": "no-store" };

export async function GET() {
  const data = await getOwnedCartItems();
  if (!data) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });
  return NextResponse.json(data, { headers: noStore });
}

export async function POST(request) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });
  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const parsed = cartItemAddSchema.safeParse(body.data);
  if (!parsed.success) return NextResponse.json({ error: "Le produit demandé est invalide.", issues: z.treeifyError(parsed.error) }, { status: 400, headers: noStore });

  const result = await addOwnedProductToCart(user.id, parsed.data.productId);
  if (!result.ok) {
    const status = result.reason === "not-found" ? 404 : result.reason === "out-of-stock" ? 409 : 400;
    const message = result.reason === "not-found" ? "Produit indisponible." : result.reason === "out-of-stock" ? "Ce produit est en rupture de stock." : "La quantité maximale de 99 articles est atteinte.";
    return NextResponse.json({ error: message }, { status, headers: noStore });
  }
  return NextResponse.json({ item: result.item }, { status: 201, headers: noStore });
}
