import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function getOwnedDashboardContacts(limit = 6) {
  const user = await getRequestSessionUser();
  if (!user) return [];

  return prisma.contact.findMany({
    where: { ownerId: user.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit,
    select: { id: true, name: true, email: true, status: true },
  });
}
