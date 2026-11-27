import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getInvoiceCandlestickStart, summarizeInvoiceCandlesticks } from "./invoice-candlesticks";

export async function getOwnedInvoiceCandlesticks(now = new Date()) {
  const user = await getRequestSessionUser();
  if (!user) return null;

  const start = getInvoiceCandlestickStart(now);
  const invoices = await prisma.invoice.findMany({
    where: { ownerId: user.id, createdAt: { gte: start, lte: now } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, amount: true, createdAt: true },
  });

  return { start, end: now, candles: summarizeInvoiceCandlesticks(invoices) };
}
