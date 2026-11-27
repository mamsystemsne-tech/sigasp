import { NextResponse } from "next/server";
import { z } from "zod";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { prisma } from "@/lib/prisma";
import { taskIdSchema, taskPatchSchema } from "@/lib/tasks/validation";

const noStore = { "Cache-Control": "no-store" };

export async function PATCH(request, { params }) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });
  const { id } = await params;
  if (!taskIdSchema.safeParse(id).success) return NextResponse.json({ error: "Identifiant invalide." }, { status: 400, headers: noStore });

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const patch = taskPatchSchema.safeParse(body.data);
  if (!patch.success) return NextResponse.json({ error: "La modification de tâche est invalide.", issues: z.treeifyError(patch.error) }, { status: 400, headers: noStore });

  const item = await prisma.$transaction(async (transaction) => {
    const result = await transaction.task.updateMany({ where: { id, ownerId: user.id }, data: patch.data });
    if (!result.count) return null;
    return transaction.task.findFirst({ where: { id, ownerId: user.id } });
  });
  if (!item) return NextResponse.json({ error: "Tâche introuvable." }, { status: 404, headers: noStore });
  return NextResponse.json(item, { headers: noStore });
}

export async function DELETE(request, { params }) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });
  const { id } = await params;
  if (!taskIdSchema.safeParse(id).success) return NextResponse.json({ error: "Identifiant invalide." }, { status: 400, headers: noStore });

  const result = await prisma.task.deleteMany({ where: { id, ownerId: user.id } });
  if (!result.count) return NextResponse.json({ error: "Tâche introuvable." }, { status: 404, headers: noStore });
  return new NextResponse(null, { status: 204, headers: noStore });
}
