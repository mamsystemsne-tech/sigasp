import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { summarizeProductCreationTrend } from "./creation-trend";
import { summarizeProductCategories } from "./category-summary";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function getOwnedProducts() {
  const user = await getRequestSessionUser();
  if (!user) return [];
  return prisma.product.findMany({
    where: { ownerId: user.id },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true, name: true, category: true, description: true, stockStatus: true },
  });
}

export async function getRecentOwnedProducts() {
  const user = await getRequestSessionUser();
  if (!user) return [];
  return prisma.product.findMany({
    where: { ownerId: user.id },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: 2,
    select: { id: true, name: true, category: true, description: true, stockStatus: true },
  });
}

export async function getOwnedProductCreationTrend(now = new Date()) {
  const user = await getRequestSessionUser();
  if (!user) return null;

  const yearStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const products = await prisma.product.findMany({
    where: { ownerId: user.id, createdAt: { gte: yearStart, lte: now } },
    select: { createdAt: true },
  });
  return summarizeProductCreationTrend(products, now);
}

export async function getOwnedProductCategorySummary() {
  const user = await getRequestSessionUser();
  if (!user) return null;

  const groups = await prisma.product.groupBy({
    by: ["category"],
    where: { ownerId: user.id },
    _count: { _all: true },
    orderBy: { category: "asc" },
  });
  return summarizeProductCategories(groups);
}

export async function getOwnedProduct(id) {
  const user = await getRequestSessionUser();
  if (!user || typeof id !== "string" || !UUID.test(id)) return null;
  return prisma.product.findFirst({
    where: { id, ownerId: user.id },
    select: { id: true, name: true, category: true, description: true, stockStatus: true },
  });
}
