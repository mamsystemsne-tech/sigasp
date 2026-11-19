const { z } = require('zod');

const jsonValueSchema = z.lazy(() => z.union([
  z.string(),
  z.number().finite(),
  z.boolean(),
  z.null(),
  z.array(jsonValueSchema),
  z.record(z.string(), jsonValueSchema),
]));

const metadataSchema = z.record(z.string(), jsonValueSchema);
const uuidSchema = z.string().uuid();
const codeSchema = z.string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[A-Za-z0-9._-]+$/)
  .transform((value) => value.toUpperCase());
const nameSchema = z.string().trim().min(1).max(180);

const createWarehouseSchema = z.object({
  code: codeSchema,
  name: nameSchema,
});

const createLocationSchema = z.object({
  warehouseId: uuidSchema,
  code: codeSchema,
  name: nameSchema,
});

const createProductSchema = z.object({
  sku: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(180),
  description: z.string().default(''),
  unit: z.string().trim().min(1).max(40).default('unit'),
  lotTrackingEnabled: z.boolean().default(false),
  expiryTrackingEnabled: z.boolean().default(false),
}).superRefine((product, context) => {
  if (product.expiryTrackingEnabled && !product.lotTrackingEnabled) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['expiryTrackingEnabled'],
      message: 'Le suivi d’expiration nécessite le suivi par lot.',
    });
  }
});

const createStockEntrySchema = z.object({
  productId: uuidSchema,
  locationId: uuidSchema.optional(),
  lotId: uuidSchema.optional(),
  operation: z.enum(['IN', 'OUT']),
  quantity: z.number().int().positive(),
  referenceCode: z.string().trim().max(120).nullable().default(null),
  reason: z.string().trim().min(2).max(2000),
  idempotencyKey: z.string().trim().min(1).max(128),
  metadata: metadataSchema.default({}),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

const listProductsSchema = paginationSchema.extend({
  search: z.string().trim().min(1).max(100).optional(),
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
});

const listWarehousesSchema = paginationSchema.extend({
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
});

const listLocationsSchema = paginationSchema.extend({
  warehouseId: uuidSchema.optional(),
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
});

const balanceQuerySchema = z.object({
  locationId: uuidSchema.optional(),
  lotId: uuidSchema.optional(),
});

const listStockEntriesSchema = paginationSchema.extend({
  productId: uuidSchema.optional(),
  locationId: uuidSchema.optional(),
  lotId: uuidSchema.optional(),
  operation: z.enum(['IN', 'OUT']).optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
}).superRefine((query, context) => {
  if (query.from && query.to && Date.parse(query.from) > Date.parse(query.to)) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['from'],
      message: 'La date de début doit précéder ou égaler la date de fin.',
    });
  }
});

module.exports = {
  balanceQuerySchema,
  createLocationSchema,
  createProductSchema,
  createStockEntrySchema,
  createWarehouseSchema,
  listLocationsSchema,
  listProductsSchema,
  listStockEntriesSchema,
  listWarehousesSchema,
  metadataSchema,
  uuidSchema,
};
