import { NextResponse } from "next/server";
import { z } from "zod";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { prisma } from "@/lib/prisma";
import { getTaskUpdatedAtRange } from "@/lib/tasks/date-range";
import { taskCreateSchema, taskListQuerySchema } from "@/lib/tasks/validation";

const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const params = new URL(request.url).searchParams;
  const query = taskListQuerySchema.safeParse({
    q: params.get("q") ?? undefined,
    priority: params.get("priority") ?? undefined,
    status: params.get("status") ?? undefined,
    scope: params.get("scope") ?? undefined,
    dateRange: params.get("dateRange") ?? undefined,
    limit: params.get("limit") ?? undefined,
    offset: params.get("offset") ?? undefined,
  });
  if (!query.success) return NextResponse.json({ error: "Les filtres de tâches sont invalides." }, { status: 400, headers: noStore });

  const { q, priority, status, scope, dateRange, limit, offset } = query.data;
  const where = {
    ownerId: user.id,
    ...(priority ? { priority } : {}),
    ...(scope ? { status: { in: scope === "ACTIVE" ? ["OPEN", "ON_HOLD"] : ["RESOLVED", "DUPLICATE", "INVALID", "WONT_FIX", "CLOSED"] } } : status ? { status } : {}),
    ...(dateRange ? { updatedAt: getTaskUpdatedAtRange(dateRange) } : {}),
    ...(q ? { description: { contains: q, mode: "insensitive" } } : {}),
  };
  const [rows, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: offset,
      take: limit + 1,
    }),
    prisma.task.count({ where }),
  ], { isolationLevel: "RepeatableRead" });
  return NextResponse.json({ items: rows.slice(0, limit), limit, offset, total, hasMore: rows.length > limit }, { headers: noStore });
}

export async function POST(request) {
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const parsed = taskCreateSchema.safeParse(body.data);
  if (!parsed.success) return NextResponse.json({ error: "Les données de tâche sont invalides.", issues: z.treeifyError(parsed.error) }, { status: 400, headers: noStore });

  const item = await prisma.task.create({ data: { ownerId: user.id, ...parsed.data } });
  return NextResponse.json(item, { status: 201, headers: noStore });
}
