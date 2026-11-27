import { NextResponse } from "next/server";
import { chatContactSearchSchema } from "@/lib/chat/validation";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const query = chatContactSearchSchema.safeParse({
    search: new URL(request.url).searchParams.get("search") ?? undefined,
    limit: new URL(request.url).searchParams.get("limit") ?? undefined,
    offset: new URL(request.url).searchParams.get("offset") ?? undefined,
  });
  if (!query.success) {
    return NextResponse.json({ error: "La recherche de membres est invalide." }, { status: 400, headers: noStore });
  }

  const { search, limit, offset } = query.data;
  const where = {
    id: { not: user.id },
    isActive: true,
    ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
  };
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: { id: true, name: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: offset,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return NextResponse.json({ items, limit, offset, total }, { headers: noStore });
}
