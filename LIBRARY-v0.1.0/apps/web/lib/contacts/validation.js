import { z } from "zod";

export const contactStatuses = ["online", "offline", "away"];
const contactStatusSchema = z.enum(contactStatuses);
export const contactIdSchema = z.uuid();

const optionalEmail = z.preprocess(
  (value) => typeof value === "string" && !value.trim() ? undefined : value,
  z.email().max(320).optional(),
);

export const contactPaginationSchema = z.object({
  q: z.string().trim().max(100).default(""),
  status: contactStatusSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

export const contactCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: optionalEmail,
  status: contactStatusSchema.default("offline"),
}).strict();
