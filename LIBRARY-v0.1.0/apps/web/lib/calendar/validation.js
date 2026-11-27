import { z } from "zod";

const isoDateTime = z.iso.datetime({ offset: true });

export const eventCreateSchema = z.object({
  title: z.string().trim().min(1).max(255),
  description: z.string().trim().max(2000).nullable().optional(),
  startsAt: isoDateTime,
  endsAt: isoDateTime,
}).refine((event) => Date.parse(event.endsAt) > Date.parse(event.startsAt), {
  message: "La date de fin doit être postérieure à la date de début.",
  path: ["endsAt"],
});

export const eventPatchSchema = z.object({
  title: z.string().trim().min(1).max(255).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  startsAt: isoDateTime.optional(),
  endsAt: isoDateTime.optional(),
}).refine((patch) => Object.keys(patch).length > 0, {
  message: "Au moins un champ doit être fourni.",
});

export const eventRangeSchema = z.object({
  from: isoDateTime.optional(),
  to: isoDateTime.optional(),
}).refine(({ from, to }) => !from || !to || Date.parse(to) > Date.parse(from), {
  message: "La date de fin doit être postérieure à la date de début.",
});
