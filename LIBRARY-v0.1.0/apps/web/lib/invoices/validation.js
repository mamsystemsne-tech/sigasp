import { z } from "zod";

export const invoiceStatuses = ["draft", "pending", "paid", "void"];
const invoiceStatusSchema = z.enum(invoiceStatuses);
const maxAmount = 9_999_999_999.99;

function hasAtMostTwoDecimalPlaces(value) {
  const [coefficient, exponent = "0"] = value.toString().toLowerCase().split("e");
  const decimalPlaces = (coefficient.split(".")[1]?.length ?? 0) - Number(exponent);
  return decimalPlaces <= 2;
}

const monetaryAmountSchema = z.number().finite().min(0).max(maxAmount).refine(
  hasAtMostTwoDecimalPlaces,
  { message: "Le montant doit avoir au maximum deux décimales." },
);

const optionalText = (max) => z.preprocess(
  (value) => typeof value === "string" && !value.trim() ? undefined : value,
  z.string().trim().max(max).optional(),
);

const optionalEmail = z.preprocess(
  (value) => typeof value === "string" && !value.trim() ? undefined : value,
  z.email().max(320).optional(),
);

const lineItemSchema = z.object({
  description: z.string().trim().min(1).max(255),
  quantity: z.number().finite().positive().max(1_000_000),
  unitPrice: monetaryAmountSchema,
});

export const invoicePaginationSchema = z.object({
  status: invoiceStatusSchema.optional(),
  q: z.string().trim().max(100).default(""),
  limit: z.coerce.number().int().min(1).max(100).default(30),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});

export const invoiceCreateSchema = z.object({
  number: z.string().trim().min(1).max(64),
  client: z.string().trim().min(1).max(255),
  amount: monetaryAmountSchema.optional(),
  lineItems: z.array(lineItemSchema).min(1).max(100).optional(),
  taxAmount: monetaryAmountSchema.default(0),
  billFromName: optionalText(255),
  billFromEmail: optionalEmail,
  billFromAddress: optionalText(4_000),
  billFromPhone: optionalText(40),
  billToEmail: optionalEmail,
  billToAddress: optionalText(4_000),
  billToPhone: optionalText(40),
  status: invoiceStatusSchema.default("draft"),
  issuedOn: z.iso.date().optional(),
}).strict().refine((invoice) => invoice.lineItems?.length || invoice.taxAmount === 0, {
  message: "Les taxes doivent être détaillées dans les lignes de la facture.",
  path: ["taxAmount"],
}).refine((invoice) => invoice.lineItems?.length || invoice.amount !== undefined, {
  message: "Un montant ou au moins une ligne détaillée est requis.",
  path: ["amount"],
});

export const invoicePatchSchema = z.object({
  client: z.string().trim().min(1).max(255).optional(),
  status: invoiceStatusSchema.optional(),
}).strict().refine((patch) => Object.keys(patch).length > 0, {
  message: "Aucune modification valide n’a été fournie.",
});

export const invoiceIdSchema = z.uuid();
