import { NextResponse } from "next/server";
import { z } from "zod";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import { contactCreateSchema, contactPaginationSchema } from "@/lib/contacts/validation";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };

export async function GET(request) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const url = new URL(request.url);
  const pagination = contactPaginationSchema.safeParse({
    q: url.searchParams.get("q") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
    offset: url.searchParams.get("offset") ?? undefined,
  });
  if (!pagination.success) {
    return NextResponse.json({ error: "Les filtres ou la pagination sont invalides." }, { status: 400, headers: noStore });
  }

  const { q, status, limit, offset } = pagination.data;
  const rows = await prisma.contact.findMany({
    where: {
      ownerId: user.id,
      ...(status ? { status } : {}),
      ...(q ? { OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ] } : {}),
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    skip: offset,
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  return NextResponse.json({
    items: rows.slice(0, limit),
    limit,
    offset,
    hasMore,
  }, { headers: noStore });
}

export async function POST(request) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Origine non autorisée." }, { status: 403, headers: noStore });
  }
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const contact = contactCreateSchema.safeParse(body.data);
  if (!contact.success) {
    return NextResponse.json({ error: "Les données du contact sont invalides.", issues: z.treeifyError(contact.error) }, { status: 400, headers: noStore });
  }

  const created = await prisma.contact.create({
    data: {
      ownerId: user.id,
      name: contact.data.name,
      email: contact.data.email,
      status: contact.data.status,
    },
  });
  return NextResponse.json(created, { status: 201, headers: noStore });
}
