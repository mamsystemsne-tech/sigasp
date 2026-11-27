import { NextResponse } from "next/server";
import { getRequestSessionUser } from "@/lib/auth/session";
import { contactIdSchema } from "@/lib/contacts/validation";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };

export async function GET(_request, { params }) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const { id } = await params;
  if (!contactIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Contact introuvable." }, { status: 404, headers: noStore });
  }

  const contact = await prisma.contact.findFirst({ where: { id, ownerId: user.id } });
  if (!contact) return NextResponse.json({ error: "Contact introuvable." }, { status: 404, headers: noStore });
  return NextResponse.json(contact, { headers: noStore });
}
