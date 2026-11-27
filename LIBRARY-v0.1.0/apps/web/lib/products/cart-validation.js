import { z } from "zod";

export const cartProductIdSchema = z.uuid();
export const cartItemIdSchema = z.uuid();
export const cartItemAddSchema = z.object({ productId: cartProductIdSchema }).strict();
export const cartItemUpdateSchema = z.object({ quantity: z.number().int().min(1).max(99) }).strict();
