import { NextResponse } from "next/server";
import { z } from "zod";
import { inboxMessageCreateSchema, inboxPaginationSchema } from "@/lib/inbox/validation";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const url = new URL(request.url);
  const pagination = inboxPaginationSchema.safeParse({
    folder: url.searchParams.get("folder") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
    offset: url.searchParams.get("offset") ?? undefined,
  });
  if (!pagination.success) {
    return NextResponse.json({ error: "Le dossier ou la pagination est invalide." }, { status: 400, headers: noStore });
  }

  const { folder, limit, offset } = pagination.data;
  const ownerFilter = folder === "sent" ? { senderId: user.id } : { recipientId: user.id };
  const rows = await prisma.inboxMessage.findMany({
    where: ownerFilter,
    include: {
      sender: { select: { id: true, name: true } },
      recipient: { select: { id: true, name: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: offset,
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit);
  const unreadCount = folder === "inbox"
    ? await prisma.inboxMessage.count({ where: { recipientId: user.id, readAt: null } })
    : undefined;

  return NextResponse.json({
    items,
    folder,
    limit,
    offset,
    hasMore,
    ...(unreadCount !== undefined ? { unreadCount } : {}),
  }, { headers: noStore });
}

export async function POST(request) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  }

  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const body = await readJsonBody(request, 96 * 1024);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const message = inboxMessageCreateSchema.safeParse(body.data);
  if (!message.success) {
    return NextResponse.json({ error: "Le message est invalide.", issues: z.treeifyError(message.error) }, { status: 400, headers: noStore });
  }
  if (message.data.recipientId === user.id) {
    return NextResponse.json({ error: "Vous ne pouvez pas vous envoyer un message." }, { status: 400, headers: noStore });
  }

  const recipient = await prisma.user.findFirst({
    where: { id: message.data.recipientId, isActive: true },
    select: { id: true },
  });
  if (!recipient) return NextResponse.json({ error: "Destinataire introuvable." }, { status: 404, headers: noStore });

  const created = await prisma.inboxMessage.create({
    data: {
      senderId: user.id,
      recipientId: recipient.id,
      subject: message.data.subject,
      body: message.data.body,
    },
    include: {
      sender: { select: { id: true, name: true } },
      recipient: { select: { id: true, name: true } },
    },
  });
  return NextResponse.json(created, { status: 201, headers: noStore });
}
