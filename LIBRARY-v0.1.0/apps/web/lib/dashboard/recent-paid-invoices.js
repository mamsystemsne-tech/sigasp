import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { buildRecentPaidInvoicesQuery } from "./recent-paid-invoices-query";

export async function getOwnedRecentPaidInvoices() {
  const user = await getRequestSessionUser();
  if (!user) return null;

  return prisma.invoice.findMany(buildRecentPaidInvoicesQuery(user.id));
}
