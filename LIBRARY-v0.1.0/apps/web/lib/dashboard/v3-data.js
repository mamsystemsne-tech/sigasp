import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { summarizeOwnedTasks } from "./v3-tasks";

export async function getOwnedTaskSummary() {
  const user = await getRequestSessionUser();
  if (!user) return null;

  const groups = await prisma.task.groupBy({
    by: ["status"],
    where: { ownerId: user.id },
    _count: { _all: true },
  });

  return summarizeOwnedTasks(groups.map(({ status, _count }) => ({ status, count: _count._all })));
}
