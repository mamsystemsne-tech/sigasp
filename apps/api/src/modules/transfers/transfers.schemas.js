'use strict';

const { z } = require('zod');

const uuidSchema = z.string().uuid();
const transferLineSchema = z.object({
  productId: uuidSchema,
  lotId: uuidSchema.optional(),
  quantity: z.number().int().positive(),
});

const createTransferSchema = z.object({
  sourceLocationId: uuidSchema,
  destinationLocationId: uuidSchema,
  approvalDefinitionId: uuidSchema.optional(),
  reason: z.string().trim().min(2).max(2000),
  idempotencyKey: z.string().trim().min(1).max(128),
  lines: z.array(transferLineSchema).min(1).max(100),
}).superRefine((transfer, context) => {
  if (transfer.sourceLocationId === transfer.destinationLocationId) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['destinationLocationId'],
      message: 'La source et la destination doivent être différentes.',
    });
  }

  const lineKeys = transfer.lines.map((line) => `${line.productId}:${line.lotId || ''}`);
  if (new Set(lineKeys).size !== lineKeys.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['lines'],
      message: 'Un même produit et lot ne peuvent apparaître qu’une fois par transfert.',
    });
  }
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

const listTransfersSchema = paginationSchema.extend({
  status: z.enum(['pending', 'completed', 'cancelled']).optional(),
});

module.exports = {
  createTransferSchema,
  listTransfersSchema,
  uuidSchema,
};
