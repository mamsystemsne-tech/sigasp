'use strict';

const { z } = require('zod');

const uuidSchema = z.string().uuid();

const registerDeviceSchema = z.object({
  deviceId: uuidSchema,
  name: z.string().trim().min(1).max(120),
  platform: z.string().trim().min(1).max(60),
  clientVersion: z.string().trim().min(1).max(50),
});

const syncOperationSchema = z.object({
  operationId: uuidSchema,
  sequence: z.number().safe().int().positive(),
  commandType: z.enum([
    'stock.movement.record',
    'procurement.request.create',
    'finance.payment.create',
  ]),
  payload: z.record(z.string(), z.unknown()),
});

const syncBatchSchema = z.object({
  batchId: uuidSchema,
  deviceId: uuidSchema,
  clientVersion: z.string().trim().min(1).max(50),
  operations: z.array(syncOperationSchema).min(1).max(100),
}).superRefine((batch, context) => {
  const operationIds = batch.operations.map((operation) => operation.operationId);
  const sequences = batch.operations.map((operation) => operation.sequence);
  if (new Set(operationIds).size !== operationIds.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['operations'],
      message: 'Une opération ne peut apparaître qu’une fois par lot.',
    });
  }
  if (new Set(sequences).size !== sequences.length
    || sequences.some((sequence, index) => (
      index > 0 && sequence !== sequences[index - 1] + 1
    ))) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['operations'],
      message: 'Les séquences du lot doivent être uniques et contiguës.',
    });
  }
});

const listOutboxSchema = z.object({
  deviceId: uuidSchema,
  after: z.coerce.number().safe().int().nonnegative().default(0),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

const acknowledgeOutboxSchema = z.object({
  deviceId: uuidSchema,
  through: z.coerce.number().safe().int().positive(),
});

module.exports = {
  acknowledgeOutboxSchema,
  listOutboxSchema,
  registerDeviceSchema,
  syncBatchSchema,
  uuidSchema,
};
