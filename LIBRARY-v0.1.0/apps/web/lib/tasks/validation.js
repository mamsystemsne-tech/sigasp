import { z } from "zod";

export const taskPriorities = ["BLOCKER", "HIGH", "NORMAL", "LOW"];
export const taskStatuses = ["OPEN", "ON_HOLD", "RESOLVED", "DUPLICATE", "INVALID", "WONT_FIX", "CLOSED"];

const priority = z.enum(taskPriorities);
const status = z.enum(taskStatuses);
const dateRange = z.enum(["TODAY", "YESTERDAY", "THIS_WEEK", "THIS_MONTH", "THIS_YEAR"]);

export const taskListQuerySchema = z.object({
  q: z.string().trim().max(100).default(""),
  priority: priority.optional(),
  status: status.optional(),
  scope: z.enum(["ACTIVE", "CLOSED"]).optional(),
  dateRange: dateRange.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

export const taskCreateSchema = z.object({
  description: z.string().trim().min(1).max(500),
  priority: priority.default("NORMAL"),
  status: status.default("OPEN"),
}).strict();

export const taskPatchSchema = z.object({
  description: z.string().trim().min(1).max(500).optional(),
  priority: priority.optional(),
  status: status.optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Au moins un champ doit être modifié.");

export const taskIdSchema = z.uuid();
