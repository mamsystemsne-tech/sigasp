'use strict';

const { z } = require('zod');

const uuidSchema = z.string().uuid();

const createLotSchema = z.object({
  productId: uuidSchema,
  lotNumber: z.string().trim().min(1).max(100).transform((value) => value.toUpperCase()),
  manufacturedOn: z.string().date().optional(),
  expiresOn: z.string().date().optional(),
  idempotencyKey: z.string().trim().min(1).max(128),
}).superRefine((lot, context) => {
  if (lot.manufacturedOn && lot.expiresOn && lot.manufacturedOn > lot.expiresOn) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['expiresOn'],
      message: 'La date d’expiration doit être postérieure à la fabrication.',
    });
  }
});

const recallLotSchema = z.object({
  reason: z.string().trim().min(3).max(2000),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

const listLotsSchema = paginationSchema.extend({
  productId: uuidSchema.optional(),
  status: z.enum(['active', 'recalled']).optional(),
  expiresBefore: z.string().date().optional(),
});

const lotBalanceQuerySchema = z.object({
  locationId: uuidSchema.optional(),
});

module.exports = {
  createLotSchema,
  listLotsSchema,
  lotBalanceQuerySchema,
  recallLotSchema,
  uuidSchema,
};
