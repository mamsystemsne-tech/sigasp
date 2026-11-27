import { z } from "zod";

export const chatMessageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
});

export const chatPaginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

export const chatContactSearchSchema = z.object({
  search: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});
