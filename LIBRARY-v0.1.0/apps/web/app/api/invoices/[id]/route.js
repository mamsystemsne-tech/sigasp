import { NextResponse } from "next/server";
import { z } from "zod";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { invoiceIdSchema, invoicePatchSchema } from "@/lib/invoices/validation";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };

export async function GET(_request, { params }) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });
  const { id } = await params;
  if (!invoiceIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Facture introuvable." }, { status: 404, headers: noStore });
  }
  const invoice = await prisma.invoice.findFirst({ where: { id, ownerId: user.id } });
  if (!invoice) return NextResponse.json({ error: "Facture introuvable." }, { status: 404, headers: noStore });
  return NextResponse.json(invoice, { headers: noStore });
}

export async function PATCH(request, { params }) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  }
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const { id } = await params;
  if (!invoiceIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Facture introuvable." }, { status: 404, headers: noStore });
  }
  const existing = await prisma.invoice.findFirst({ where: { id, ownerId: user.id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Facture introuvable." }, { status: 404, headers: noStore });

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const patch = invoicePatchSchema.safeParse(body.data);
  if (!patch.success) {
    return NextResponse.json({ error: "La modification de la facture est invalide.", issues: z.treeifyError(patch.error) }, { status: 400, headers: noStore });
  }

  const updated = await prisma.invoice.update({
    where: { id },
    data: patch.data,
  });
  return NextResponse.json(updated, { headers: noStore });
}
