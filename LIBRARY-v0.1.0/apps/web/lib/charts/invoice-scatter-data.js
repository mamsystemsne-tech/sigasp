import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { summarizePaidInvoiceScatter } from "./invoice-scatter";

export async function getOwnedPaidInvoiceScatter(now = new Date()) {
  const user = await getRequestSessionUser();
  if (!user) return null;
  const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const invoices = await prisma.invoice.findMany({
    where: { ownerId: user.id, status: "paid", issuedOn: { gte: start, lte: now } },
    orderBy: [{ issuedOn: "asc" }, { id: "asc" }],
    select: { id: true, amount: true, issuedOn: true, status: true },
  });
  return summarizePaidInvoiceScatter(invoices, now.getUTCFullYear());
}
