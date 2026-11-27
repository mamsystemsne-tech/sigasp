import { NextResponse } from "next/server";
import { z } from "zod";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };
const messageIdSchema = z.uuid();

export async function GET(_request, { params }) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const { id } = await params;
  if (!messageIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Message introuvable." }, { status: 404, headers: noStore });
  }
  const message = await prisma.inboxMessage.findFirst({
    where: { id, OR: [{ senderId: user.id }, { recipientId: user.id }] },
    include: {
      sender: { select: { id: true, name: true } },
      recipient: { select: { id: true, name: true } },
    },
  });
  if (!message) return NextResponse.json({ error: "Message introuvable." }, { status: 404, headers: noStore });
  return NextResponse.json(message, { headers: noStore });
}
