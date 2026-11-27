import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { isAdminUser } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";

export async function getAdminRecentUsers(limit = 6) {
  const user = await getRequestSessionUser();
  if (!isAdminUser(user)) return { authorized: false, users: [] };

  const users = await prisma.user.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit,
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  });
  return { authorized: true, users };
}
