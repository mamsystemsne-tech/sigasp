import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { buildInvoiceItemRankingQuery } from "./invoice-item-ranking-query";

function toLatestLineItems(invoices) {
  return invoices.flatMap((invoice) => {
    if (!Array.isArray(invoice.lineItems)) return [];
    return invoice.lineItems.flatMap((item, index) => {
      if (
        !item || typeof item.description !== "string" || !item.description.trim()
        || !Number.isFinite(item.quantity) || item.quantity <= 0
        || !Number.isFinite(item.total) || item.total < 0
      ) return [];
      return [{
        id: `${invoice.id}-${index}`,
        description: item.description,
        quantity: String(item.quantity),
        revenue: Number(item.total).toFixed(2),
        invoiceNumber: invoice.number,
        issuedOn: invoice.issuedOn.toISOString(),
      }];
    });
  }).slice(0, 6);
}

export async function getOwnedInvoiceItemHighlights(now = new Date()) {
  const user = await getRequestSessionUser();
  if (!user) return null;

  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
  const currentDate = now.toISOString().slice(0, 10);
  const [recentInvoices, monthlyRanking] = await Promise.all([
    prisma.invoice.findMany({
      where: { ownerId: user.id, status: "paid", lineItems: { not: null } },
      orderBy: [{ issuedOn: "desc" }, { id: "desc" }],
      take: 6,
      select: { id: true, number: true, issuedOn: true, lineItems: true },
    }),
    prisma.$queryRaw(buildInvoiceItemRankingQuery(user.id, monthStart, currentDate)),
  ]);

  return {
    latest: toLatestLineItems(recentInvoices),
    month: monthlyRanking.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      revenue: item.revenue,
      invoiceCount: item.invoiceCount,
    })),
    monthLabel: new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(now),
  };
}
