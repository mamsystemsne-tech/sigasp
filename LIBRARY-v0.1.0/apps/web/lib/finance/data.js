import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { summarizeInvoiceFinance } from "./summary";

export async function getOwnedInvoiceFinanceSummary() {
  const user = await getRequestSessionUser();
  if (!user) return null;
  const invoices = await prisma.invoice.findMany({
    where: { ownerId: user.id, status: { in: ["paid", "pending"] } },
    select: { amount: true, status: true },
  });
  return summarizeInvoiceFinance(invoices);
}
