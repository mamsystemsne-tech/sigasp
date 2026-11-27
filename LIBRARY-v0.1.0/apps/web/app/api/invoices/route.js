import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getRequestSessionUser } from "@/lib/auth/session";
import { hasTrustedOrigin, readJsonBody } from "@/lib/http/request";
import {
  invoiceCreateSchema,
  invoicePaginationSchema,
} from "@/lib/invoices/validation";
import { prisma } from "@/lib/prisma";

const noStore = { "Cache-Control": "no-store" };
const maxAmount = new Prisma.Decimal("9999999999.99");

function calculateInvoice(create) {
  if (!create.lineItems) {
    return {
      lineItems: null,
      subtotal: null,
      taxAmount: create.taxAmount === 0 ? null : new Prisma.Decimal(create.taxAmount).toFixed(2),
      amount: new Prisma.Decimal(create.amount).toFixed(2),
    };
  }

  const lineItems = create.lineItems.map((item) => {
    const total = new Prisma.Decimal(item.quantity)
      .mul(item.unitPrice)
      .toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
    return { ...item, total: Number(total.toFixed(2)) };
  });
  const subtotal = lineItems.reduce(
    (sum, item) => sum.plus(item.total),
    new Prisma.Decimal(0),
  ).toDecimalPlaces(2);
  const taxAmount = new Prisma.Decimal(create.taxAmount).toDecimalPlaces(2);
  const amount = subtotal.plus(taxAmount).toDecimalPlaces(2);
  if (amount.greaterThan(maxAmount)) return null;

  return {
    lineItems,
    subtotal: subtotal.toFixed(2),
    taxAmount: taxAmount.toFixed(2),
    amount: amount.toFixed(2),
  };
}

export async function GET(request) {
  const user = await getRequestSessionUser();
  if (!user) return NextResponse.json({ error: "Authentification requise." }, { status: 401, headers: noStore });

  const url = new URL(request.url);
  const pagination = invoicePaginationSchema.safeParse({
    status: url.searchParams.get("status") ?? undefined,
    q: url.searchParams.get("q") ?? undefined,
    limit: url.searchParams.get("limit") ?? undefined,
    offset: url.searchParams.get("offset") ?? undefined,
  });
  if (!pagination.success) {
    return NextResponse.json({ error: "Les filtres ou la pagination sont invalides." }, { status: 400, headers: noStore });
  }

  const { status, q, limit, offset } = pagination.data;
  const where = {
    ownerId: user.id,
    ...(status ? { status } : {}),
    ...(q ? { OR: [
      { number: { contains: q, mode: "insensitive" } },
      { client: { contains: q, mode: "insensitive" } },
    ] } : {}),
  };
  const rows = await prisma.invoice.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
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

  const body = await readJsonBody(request, 96 * 1024);
  if (!body.ok) return NextResponse.json({ error: body.message }, { status: body.status, headers: noStore });
  const parsed = invoiceCreateSchema.safeParse(body.data);
  if (!parsed.success) {
    return NextResponse.json({ error: "Les données de la facture sont invalides.", issues: z.treeifyError(parsed.error) }, { status: 400, headers: noStore });
  }

  const calculated = calculateInvoice(parsed.data);
  if (!calculated) {
    return NextResponse.json({ error: "Le total dépasse le montant maximal autorisé." }, { status: 400, headers: noStore });
  }
  try {
    const created = await prisma.invoice.create({
      data: {
        ownerId: user.id,
        number: parsed.data.number,
        client: parsed.data.client,
        ...calculated,
        billFromName: parsed.data.billFromName,
        billFromEmail: parsed.data.billFromEmail,
        billFromAddress: parsed.data.billFromAddress,
        billFromPhone: parsed.data.billFromPhone,
        billToEmail: parsed.data.billToEmail,
        billToAddress: parsed.data.billToAddress,
        billToPhone: parsed.data.billToPhone,
        status: parsed.data.status,
        issuedOn: new Date(`${parsed.data.issuedOn ?? new Date().toISOString().slice(0, 10)}T00:00:00.000Z`),
      },
    });
    return NextResponse.json(created, { status: 201, headers: noStore });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "Ce numéro de facture existe déjà dans votre compte." }, { status: 409, headers: noStore });
    }
    throw error;
  }
}
