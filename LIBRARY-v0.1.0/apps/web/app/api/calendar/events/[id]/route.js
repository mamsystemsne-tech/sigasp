import { NextResponse } from "next/server";
import { z } from "zod";
import { eventPatchSchema } from "@/lib/calendar/validation";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };
const eventIdSchema = z.uuid();

async function getOwnedEvent(userId, id) {
  if (!eventIdSchema.safeParse(id).success) return null;
  return prisma.calendarEvent.findFirst({ where: { id, ownerId: userId } });
}

export async function GET(_request, { params }) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });
  const { id } = await params;
  const event = await getOwnedEvent(user.id, id);
  if (!event) return NextResponse.json({ error: "Événement introuvable." }, { status: 404, headers: noStore });
  return NextResponse.json(event, { headers: noStore });
}

export async function PATCH(request, { params }) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  }
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const { id } = await params;
  const current = await getOwnedEvent(user.id, id);
  if (!current) return NextResponse.json({ error: "Événement introuvable." }, { status: 404, headers: noStore });
  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const patch = eventPatchSchema.safeParse(body.data);
  if (!patch.success) {
    return NextResponse.json({ error: "Les données de l’événement sont invalides.", issues: z.treeifyError(patch.error) }, { status: 400, headers: noStore });
  }

  const startsAt = patch.data.startsAt ? new Date(patch.data.startsAt) : current.startsAt;
  const endsAt = patch.data.endsAt ? new Date(patch.data.endsAt) : current.endsAt;
  if (endsAt <= startsAt) {
    return NextResponse.json({ error: "La date de fin doit être postérieure à la date de début." }, { status: 400, headers: noStore });
  }

  const updated = await prisma.calendarEvent.update({
    where: { id },
    data: {
      ...(patch.data.title !== undefined ? { title: patch.data.title } : {}),
      ...(patch.data.description !== undefined ? { description: patch.data.description } : {}),
      ...(patch.data.startsAt ? { startsAt } : {}),
      ...(patch.data.endsAt ? { endsAt } : {}),
    },
  });
  return NextResponse.json(updated, { headers: noStore });
}

export async function DELETE(request, { params }) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  }
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const { id } = await params;
  const event = await getOwnedEvent(user.id, id);
  if (!event) return NextResponse.json({ error: "Événement introuvable." }, { status: 404, headers: noStore });
  await prisma.calendarEvent.delete({ where: { id } });
  return NextResponse.json({ success: true }, { headers: noStore });
}
