import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { summarizeInvoiceStatusesByMonth } from "./invoice-statuses";

export async function getOwnedInvoiceStatusByMonth(now = new Date()) {
  const user = await getRequestSessionUser();
  if (!user) return null;
  const yearStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const invoices = await prisma.invoice.findMany({
    where: { ownerId: user.id, issuedOn: { gte: yearStart, lte: now } },
    select: { status: true, issuedOn: true },
  });
  return summarizeInvoiceStatusesByMonth(invoices, now.getUTCFullYear());
}
