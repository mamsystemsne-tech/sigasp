import { NextResponse } from "next/server";
import { z } from "zod";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin } from "@/lib/http/request";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };
const messageIdSchema = z.uuid();

export async function PATCH(request, { params }) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  }
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const { id } = await params;
  if (!messageIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Message introuvable." }, { status: 404, headers: noStore });
  }

  const updated = await prisma.$transaction(async (transaction) => {
    const message = await transaction.inboxMessage.findFirst({
      where: { id, recipientId: user.id },
      select: { id: true },
    });
    if (!message) return null;
    await transaction.inboxMessage.updateMany({
      where: { id, recipientId: user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return transaction.inboxMessage.findUnique({
      where: { id },
      include: {
        sender: { select: { id: true, name: true } },
        recipient: { select: { id: true, name: true } },
      },
    });
  });

  if (!updated) return NextResponse.json({ error: "Message introuvable." }, { status: 404, headers: noStore });
  return NextResponse.json(updated, { headers: noStore });
}
