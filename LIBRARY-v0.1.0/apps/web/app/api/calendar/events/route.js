import { NextResponse } from "next/server";
import { z } from "zod";
import { eventCreateSchema, eventRangeSchema } from "@/lib/calendar/validation";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const range = eventRangeSchema.safeParse({
    from: new URL(request.url).searchParams.get("from") ?? undefined,
    to: new URL(request.url).searchParams.get("to") ?? undefined,
  });
  if (!range.success) {
    return NextResponse.json({ error: "La période demandée est invalide." }, { status: 400, headers: noStore });
  }

  const { from, to } = range.data;
  const items = await prisma.calendarEvent.findMany({
    where: {
      ownerId: user.id,
      ...(from || to ? {
        ...(to ? { startsAt: { lt: new Date(to) } } : {}),
        ...(from ? { endsAt: { gt: new Date(from) } } : {}),
      } : {}),
    },
    orderBy: { startsAt: "asc" },
  });
  return NextResponse.json({ items }, { headers: noStore });
}

export async function POST(request) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  }
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const event = eventCreateSchema.safeParse(body.data);
  if (!event.success) {
    return NextResponse.json({ error: "Les données de l’événement sont invalides.", issues: z.treeifyError(event.error) }, { status: 400, headers: noStore });
  }

  const created = await prisma.calendarEvent.create({
    data: {
      ownerId: user.id,
      title: event.data.title,
      description: event.data.description ?? null,
      startsAt: new Date(event.data.startsAt),
      endsAt: new Date(event.data.endsAt),
    },
  });
  return NextResponse.json(created, { status: 201, headers: noStore });
}
