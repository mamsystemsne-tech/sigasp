import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getSixMonthInvoiceRange, summarizeSixMonthInvoiceSales } from "./six-month-invoice-sales";

export async function getSixMonthInvoiceSales(now = new Date()) {
  const user = await getRequestSessionUser();
  if (!user) return null;

  const invoices = await prisma.invoice.findMany({
    where: { ownerId: user.id, status: "paid", issuedOn: { gte: getSixMonthInvoiceRange(now), lte: now } },
    select: { amount: true, issuedOn: true, status: true },
  });
  return summarizeSixMonthInvoiceSales(invoices, now);
}
