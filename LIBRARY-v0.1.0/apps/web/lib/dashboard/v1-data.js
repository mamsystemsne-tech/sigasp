import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { getPaidInvoiceQueryRange, summarizePaidInvoiceSales } from "./v1-sales";

export async function getPaidInvoiceSalesSummary(now = new Date()) {
  const user = await getRequestSessionUser();
  if (!user) return null;

  const invoices = await prisma.invoice.findMany({
    where: {
      ownerId: user.id,
      status: "paid",
      issuedOn: { gte: getPaidInvoiceQueryRange(now), lte: now },
    },
    select: { amount: true, issuedOn: true, status: true },
  });

  return summarizePaidInvoiceSales(invoices, now);
}

export const getDashboardV1Sales = getPaidInvoiceSalesSummary;
