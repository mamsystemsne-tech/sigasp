import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function getOwnedDashboardInboxMessages(limit = 6) {
  const user = await getRequestSessionUser();
  if (!user) return [];

  return prisma.inboxMessage.findMany({
    where: { recipientId: user.id },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit,
    select: {
      id: true,
      subject: true,
      readAt: true,
      createdAt: true,
      sender: { select: { name: true } },
    },
  });
}
