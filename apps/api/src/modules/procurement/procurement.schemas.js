'use strict';

const { z } = require('zod');

const uuidSchema = z.string().uuid();
const codeSchema = z.string().trim().min(1).max(80)
  .regex(/^[A-Za-z0-9._-]+$/)
  .transform((value) => value.toUpperCase());
const currencySchema = z.string().trim().length(3)
  .regex(/^[A-Za-z]{3}$/)
  .transform((value) => value.toUpperCase());
const quantitySchema = z.string().regex(/^\d{1,15}(\.\d{1,3})?$/)
  .refine((value) => Number(value) > 0, 'La quantité doit être positive.')
  .transform((value) => {
    const [integer, fraction = ''] = value.split('.');
    return `${integer}.${fraction.padEnd(3, '0')}`;
  });
const priceSchema = z.string().regex(/^\d{1,14}(\.\d{1,4})?$/)
  .transform((value) => {
    const [integer, fraction = ''] = value.split('.');
    return `${integer}.${fraction.padEnd(4, '0')}`;
  });
const pageSchema = z.coerce.number().int().min(1).default(1);
const pageSizeSchema = z.coerce.number().int().min(1).max(100).default(25);

const createSupplierSchema = z.object({
  code: codeSchema,
  name: z.string().trim().min(1).max(180),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase())
    .optional(),
  phone: z.string().trim().min(1).max(40).optional(),
  registrationNumber: z.string().trim().min(1).max(100).optional(),
});

const updateSupplierSchema = z.object({
  expectedVersion: z.number().int().min(1),
  name: z.string().trim().min(1).max(180).optional(),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase())
    .nullable().optional(),
  phone: z.string().trim().min(1).max(40).nullable().optional(),
  registrationNumber: z.string().trim().min(1).max(100).nullable().optional(),
  isActive: z.boolean().optional(),
}).strict().refine((value) => (
  Object.keys(value).some((key) => key !== 'expectedVersion')
), { message: 'Au moins un champ fournisseur doit être modifié.' });

const deactivateSupplierSchema = z.object({
  expectedVersion: z.coerce.number().int().min(1),
});

const listSuppliersQueryInputSchema = z.object({
  page: pageSchema,
  pageSize: pageSizeSchema,
  search: z.string().trim().max(120).optional(),
  active: z.enum(['true', 'false']).optional(),
});

const listSuppliersSchema = listSuppliersQueryInputSchema.transform((filters) => ({
  ...filters,
  active: filters.active === undefined ? undefined : filters.active === 'true',
}));

const requestLineSchema = z.object({
  productId: uuidSchema.nullable().optional(),
  description: z.string().trim().min(1).max(500),
  quantity: quantitySchema,
  unit: z.string().trim().min(1).max(40).default('unit'),
  estimatedUnitPrice: priceSchema.nullable().optional(),
  specifications: z.record(z.string(), z.unknown()).default({}),
});

const createRequestSchema = z.object({
  code: codeSchema,
  title: z.string().trim().min(1).max(180),
  description: z.string().trim().max(10000).default(''),
  currency: currencySchema.default('EUR'),
  requiredBy: z.string().date().optional(),
  approvalDefinitionId: uuidSchema.optional(),
  idempotencyKey: z.string().trim().min(1).max(128),
  lines: z.array(requestLineSchema).min(1).max(100),
});

const listRequestsSchema = z.object({
  page: pageSchema,
  pageSize: pageSizeSchema,
  status: z.enum(['open', 'awarded']).optional(),
  search: z.string().trim().max(120).optional(),
});

const quoteLineSchema = z.object({
  requestLineId: uuidSchema,
  unitPrice: priceSchema,
  notes: z.string().trim().max(2000).default(''),
});

const createQuoteSchema = z.object({
  supplierId: uuidSchema,
  quoteReference: z.string().trim().min(1).max(100),
  currency: currencySchema,
  deliveryDays: z.number().int().min(0).max(3650),
  idempotencyKey: z.string().trim().min(1).max(128),
  lines: z.array(quoteLineSchema).min(1).max(100),
});

const awardQuoteSchema = z.object({
  quoteId: uuidSchema,
  idempotencyKey: z.string().trim().min(1).max(128),
});

const createReceiptSchema = z.object({
  receiptNumber: z.string().trim().min(1).max(100),
  receivedOn: z.string().date(),
  idempotencyKey: z.string().trim().min(1).max(128),
  notes: z.string().trim().max(2000).default(''),
  lines: z.array(z.object({
    purchaseOrderLineId: uuidSchema,
    quantityReceived: quantitySchema,
    locationId: uuidSchema.optional(),
    lotId: uuidSchema.optional(),
  })).min(1).max(100),
}).superRefine((receipt, context) => {
  const lineIds = receipt.lines.map((line) => line.purchaseOrderLineId);
  if (new Set(lineIds).size !== lineIds.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['lines'],
      message: 'Une ligne de commande ne peut apparaître qu’une fois par réception.',
    });
  }
});

const createSupplierInvoiceSchema = z.object({
  purchaseOrderId: uuidSchema,
  invoiceNumber: z.string().trim().min(1).max(120),
  invoiceDate: z.string().date(),
  currency: currencySchema,
  idempotencyKey: z.string().trim().min(1).max(128),
  exceptionApprovalDefinitionId: uuidSchema.optional(),
  lines: z.array(z.object({
    purchaseOrderLineId: uuidSchema,
    quantityInvoiced: quantitySchema,
    unitPrice: priceSchema,
  })).min(1).max(100),
}).superRefine((invoice, context) => {
  const lineIds = invoice.lines.map((line) => line.purchaseOrderLineId);
  if (new Set(lineIds).size !== lineIds.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['lines'],
      message: 'Une ligne de commande ne peut apparaître qu’une fois par facture.',
    });
  }
});

const listPurchaseOrdersSchema = z.object({
  page: pageSchema,
  pageSize: pageSizeSchema,
  requestId: uuidSchema.optional(),
});

const listReceiptsSchema = z.object({
  page: pageSchema,
  pageSize: pageSizeSchema,
  purchaseOrderId: uuidSchema.optional(),
});

const listSupplierInvoicesSchema = z.object({
  page: pageSchema,
  pageSize: pageSizeSchema,
  purchaseOrderId: uuidSchema.optional(),
  status: z.enum(['matched', 'exception_pending', 'exception_accepted']).optional(),
});

module.exports = {
  awardQuoteSchema,
  createReceiptSchema,
  createQuoteSchema,
  createRequestSchema,
  createSupplierSchema,
  deactivateSupplierSchema,
  createSupplierInvoiceSchema,
  listPurchaseOrdersSchema,
  listReceiptsSchema,
  listRequestsSchema,
  listSuppliersSchema,
  updateSupplierSchema,
  listSuppliersQueryInputSchema,
  listSupplierInvoicesSchema,
  uuidSchema,
};
