import { NextResponse } from "next/server";
import { z } from "zod";
import { chatMessageSchema, chatPaginationSchema } from "@/lib/chat/validation";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };
const peerIdSchema = z.string().min(1).max(64);

async function getActivePeer(peerId, userId) {
  if (!peerIdSchema.safeParse(peerId).success || peerId === userId) return null;
  return prisma.user.findFirst({
    where: { id: peerId, isActive: true },
    select: { id: true },
  });
}

export async function GET(request, { params }) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const { peerId } = await params;
  if (!await getActivePeer(peerId, user.id)) {
    return NextResponse.json({ error: "Membre introuvable." }, { status: 404, headers: noStore });
  }

  const url = new URL(request.url);
  const pagination = chatPaginationSchema.safeParse({
    limit: url.searchParams.get("limit") ?? undefined,
    offset: url.searchParams.get("offset") ?? undefined,
  });
  if (!pagination.success) {
    return NextResponse.json({ error: "La pagination demandée est invalide." }, { status: 400, headers: noStore });
  }

  const { limit, offset } = pagination.data;
  const rows = await prisma.chatMessage.findMany({
    where: {
      OR: [
        { senderId: user.id, recipientId: peerId },
        { senderId: peerId, recipientId: user.id },
      ],
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: offset,
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit).reverse();

  return NextResponse.json({ items, limit, offset, hasMore }, { headers: noStore });
}

export async function POST(request, { params }) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  }

  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const { peerId } = await params;
  if (!await getActivePeer(peerId, user.id)) {
    return NextResponse.json({ error: "Membre introuvable." }, { status: 404, headers: noStore });
  }

  const body = await readJsonBody(request, 20 * 1024);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const message = chatMessageSchema.safeParse(body.data);
  if (!message.success) {
    return NextResponse.json({ error: "Le message est invalide.", issues: z.treeifyError(message.error) }, { status: 400, headers: noStore });
  }

  const created = await prisma.chatMessage.create({
    data: { senderId: user.id, recipientId: peerId, body: message.data.body },
  });
  return NextResponse.json(created, { status: 201, headers: noStore });
}
