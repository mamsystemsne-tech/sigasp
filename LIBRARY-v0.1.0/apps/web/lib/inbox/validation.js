import { z } from "zod";

export const inboxFolderSchema = z.enum(["inbox", "sent"]).default("inbox");

export const inboxPaginationSchema = z.object({
  folder: inboxFolderSchema,
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

export const inboxMessageCreateSchema = z.object({
  recipientId: z.string().min(1).max(64),
  subject: z.string().trim().min(1).max(255),
  body: z.string().trim().min(1).max(20_000),
});
