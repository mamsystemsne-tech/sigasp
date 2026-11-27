import "server-only";
import { getRequestSessionUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const itemSelect = {
  id: true,
  quantity: true,
  product: { select: { id: true, name: true, category: true, stockStatus: true } },
};

export async function getOwnedCartItems() {
  const user = await getRequestSessionUser();
  if (!user) return null;
  const items = await prisma.cartItem.findMany({
    where: { ownerId: user.id, product: { ownerId: user.id } },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: itemSelect,
  });
  return { items };
}

export async function addOwnedProductToCart(ownerId, productId) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        const product = await tx.product.findFirst({
          where: { id: productId, ownerId },
          select: { id: true, stockStatus: true },
        });
        if (!product) return { ok: false, reason: "not-found" };
        if (product.stockStatus === "out_of_stock") return { ok: false, reason: "out-of-stock" };

        const current = await tx.cartItem.findUnique({
          where: { ownerId_productId: { ownerId, productId } },
          select: { id: true, quantity: true },
        });
        if (current?.quantity >= 99) return { ok: false, reason: "quantity-limit" };

        const item = current
          ? await tx.cartItem.update({ where: { id: current.id }, data: { quantity: { increment: 1 } }, select: itemSelect })
          : await tx.cartItem.create({ data: { ownerId, productId, quantity: 1 }, select: itemSelect });
        return { ok: true, item };
      }, { isolationLevel: "Serializable" });
    } catch (error) {
      if (error?.code === "P2034" && attempt === 0) continue;
      if (error?.code === "P2002" && attempt === 0) continue;
      throw error;
    }
  }
  return { ok: false, reason: "conflict" };
}

export async function updateOwnedCartItem(ownerId, id, quantity) {
  const result = await prisma.cartItem.updateMany({
    where: { id, ownerId, product: { ownerId } },
    data: { quantity },
  });
  return result.count === 1;
}

export async function removeOwnedCartItem(ownerId, id) {
  const result = await prisma.cartItem.deleteMany({ where: { id, ownerId, product: { ownerId } } });
  return result.count === 1;
}
