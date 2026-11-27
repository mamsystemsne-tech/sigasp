import { NextResponse } from "next/server";
import { z } from "zod";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { cartItemIdSchema, cartItemUpdateSchema } from "@/lib/products/cart-validation";
import { removeOwnedCartItem, updateOwnedCartItem } from "@/lib/products/cart-data";

const noStore = { "Cache-Control": "no-store" };

export async function PATCH(request, { params }) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });
  const { id } = await params;
  const validId = cartItemIdSchema.safeParse(id);
  if (!validId.success) return NextResponse.json({ error: "L’article demandé est invalide." }, { status: 400, headers: noStore });
  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const parsed = cartItemUpdateSchema.safeParse(body.data);
  if (!parsed.success) return NextResponse.json({ error: "La quantité doit être comprise entre 1 et 99." }, { status: 400, headers: noStore });
  const updated = await updateOwnedCartItem(user.id, validId.data, parsed.data.quantity);
  if (!updated) return NextResponse.json({ error: "Article introuvable." }, { status: 404, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}

export async function DELETE(request, { params }) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });
  const { id } = await params;
  const validId = cartItemIdSchema.safeParse(id);
  if (!validId.success) return NextResponse.json({ error: "L’article demandé est invalide." }, { status: 400, headers: noStore });
  const removed = await removeOwnedCartItem(user.id, validId.data);
  if (!removed) return NextResponse.json({ error: "Article introuvable." }, { status: 404, headers: noStore });
  return NextResponse.json({ ok: true }, { headers: noStore });
}
