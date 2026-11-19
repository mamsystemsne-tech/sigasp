/**
 * Module utilitaire partagé : httpSchemas.js.
 *
 * Définit des schémas JSON Schema réutilisables pour la validation des
 * paramètres de route, des corps de requête et des requêtes query.
 */

const idParamSchema = {
  type: "object",
  required: ["id"],
  additionalProperties: false,
  properties: {
    id: { type: "integer", minimum: 1 }
  }
};

const productIdParamSchema = {
  type: "object",
  required: ["productId"],
  additionalProperties: false,
  properties: {
    productId: { type: "integer", minimum: 1 }
  }
};

const emptyQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {}
};

const nullableString = {
  anyOf: [{ type: "string" }, { type: "null" }]
};

const productCreateBodySchema = {
  type: "object",
  required: ["sku", "name"],
  additionalProperties: false,
  properties: {
    sku: { type: "string", minLength: 8 },
    name: { type: "string", minLength: 2 },
    description: { type: "string" },
    unit: { type: "string", minLength: 1 },
    unitPrice: { type: "number", minimum: 0 },
    reorderLevel: { type: "integer", minimum: 0 },
    productCode: { type: "string" },
    categoryCode: { type: "string" },
    productTypeCode: { type: "string" },
    longDescription: { type: "string" },
    shortDescription: { type: "string" },
    unitOfMeasure: { type: "string" },
    whoFamily: { type: "string" },
    clic: { type: "string" },
    manufacturerId: { type: "integer", minimum: 1 },
    manufacturerName: { type: "string", minLength: 2 },
    qualityCategory: { type: "string" },
    metadata: { type: "object", additionalProperties: true },
    dosage: { type: "string" },
    pharmaceuticalForm: { type: "string" },
    barcode: { type: "string" },
    gtin: { type: "string" },
    batchTracking: { type: "boolean" },
    expiryTracking: { type: "boolean" },
    coldChainRequired: { type: "boolean" },
    narcoticControlled: { type: "boolean" },
    minStockLevel: { type: "integer", minimum: 0 },
    maxStockLevel: { type: "integer", minimum: 0 },
    serviceCapabilities: {
      type: "array",
      items: {
        type: "object",
        required: ["serviceCode"],
        additionalProperties: false,
        properties: {
          serviceCode: { type: "string", minLength: 1 },
          enabled: { type: "boolean" }
        }
      }
    },
    channels: {
      type: "array",
      items: { type: "string", minLength: 1 }
    }
  }
};

const productUpdateBodySchema = {
  ...productCreateBodySchema,
  required: [],
  minProperties: 1
};

const manufacturerCreateBodySchema = {
  type: "object",
  required: ["name"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 2 },
    country: { type: "string" },
    whoPrequalified: { type: "boolean" },
    certification: { type: "object", additionalProperties: true }
  }
};

const paginationQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const searchQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    q: { type: "string", minLength: 1 },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const auditLogsQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    action: { type: "string" },
    entity_type: { type: "string" },
    user_id: { type: "integer", minimum: 1 },
    startDate: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    endDate: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const alertQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    status: { type: "string" },
    type: { type: "string" },
    priority: { type: "string" },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const alertCreateBodySchema = {
  type: "object",
  required: ["type", "title", "message"],
  additionalProperties: false,
  properties: {
    type: {
      type: "string",
      enum: [
        "STOCK_LOW",
        "STOCK_HIGH",
        "EXPIRING_PRODUCT",
        "PAYMENT_DUE",
        "BUDGET_EXCEEDED",
        "SUPPLIER_RATING",
        "PURCHASE_DELAY",
        "QUALITY_ISSUE",
        "SYSTEM_MAINTENANCE"
      ]
    },
    title: { type: "string", minLength: 1, maxLength: 255 },
    message: { type: "string", minLength: 1 },
    priority: { type: "string", enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
    status: { type: "string", enum: ["ACTIVE", "ACKNOWLEDGED", "RESOLVED", "DISMISSED"] },
    relatedEntityId: { type: "integer", minimum: 1 },
    relatedEntityType: { type: "string" },
    metadata: { type: "object", additionalProperties: true }
  }
};

const alertUpdateBodySchema = {
  type: "object",
  required: ["status"],
  additionalProperties: false,
  properties: {
    status: { type: "string", enum: ["ACTIVE", "ACKNOWLEDGED", "RESOLVED", "DISMISSED"] }
  }
};

const jsonObjectSchema = {
  type: "object",
  additionalProperties: true
};

const quoteQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    purchase_request_id: { type: "integer", minimum: 1 },
    supplier_id: { type: "integer", minimum: 1 },
    status: { type: "string" },
    search: { type: "string" },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 },
    sortBy: { type: "string" },
    sortOrder: { type: "string", enum: ["asc", "desc"] }
  }
};

const reportQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    warehouseId: { type: "integer", minimum: 1 },
    productId: { type: "integer", minimum: 1 },
    supplierId: { type: "integer", minimum: 1 },
    projectId: { type: "integer", minimum: 1 },
    status: { type: "string" },
    startDate: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    endDate: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    method: { type: "string" },
    minRating: { type: "number", minimum: 0 },
    format: { type: "string", enum: ["csv", "excel"] },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const documentQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    type: { type: "string" },
    linkedModule: { type: "string" },
    linkedEntityId: { type: "integer", minimum: 1 },
    status: { type: "string" },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const warehouseTransferQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    from_warehouse_id: { type: "integer", minimum: 1 },
    to_warehouse_id: { type: "integer", minimum: 1 },
    status: { type: "string" },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const internalTransferQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    organization_id: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const stockDisposalQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    organization_id: { type: "integer", minimum: 1 },
    reason: { type: "string" },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const subscriptionCreateBodySchema = {
  type: "object",
  required: ["plan", "startDate"],
  additionalProperties: false,
  properties: {
    plan: { type: "string", enum: ["FREE", "BASIC", "PREMIUM", "ENTERPRISE"] },
    startDate: { type: "string", minLength: 1 },
    endDate: { type: "string", minLength: 1 },
    status: { type: "string", enum: ["ACTIVE", "TRIAL", "SUSPENDED", "CANCELLED", "EXPIRED"] },
    paymentMethod: { type: "string", enum: ["CARD", "BANK_TRANSFER", "PAYPAL", "OTHER"] },
    monthlyPrice: { type: "number", minimum: 0 },
    features: { type: "object", additionalProperties: true }
  }
};

const subscriptionUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    plan: { type: "string", enum: ["FREE", "BASIC", "PREMIUM", "ENTERPRISE"] },
    startDate: { type: "string", minLength: 1 },
    endDate: { type: "string", minLength: 1 },
    status: { type: "string", enum: ["ACTIVE", "TRIAL", "SUSPENDED", "CANCELLED", "EXPIRED"] },
    paymentMethod: { type: "string", enum: ["CARD", "BANK_TRANSFER", "PAYPAL", "OTHER"] },
    monthlyPrice: { type: "number", minimum: 0 },
    features: { type: "object", additionalProperties: true }
  }
};

const quoteCreateBodySchema = {
  type: "object",
  required: ["purchaseRequestId", "supplierId", "leadTime", "items"],
  additionalProperties: false,
  properties: {
    purchaseRequestId: { type: "integer", minimum: 1 },
    supplierId: { type: "integer", minimum: 1 },
    leadTime: { type: "integer", minimum: 1 },
    deliveryDate: { type: "string", minLength: 1 },
    notes: { type: "string" },
    items: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["productId", "quantity", "unitPrice"],
        properties: {
          productId: { type: "integer", minimum: 1 },
          quantity: { type: "integer", minimum: 1 },
          unitPrice: { type: "number", minimum: 0 },
          notes: { type: "string" }
        }
      }
    }
  }
};

const quoteUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    leadTime: { type: "integer", minimum: 1 },
    deliveryDate: { type: "string", minLength: 1 },
    notes: { type: "string" },
    status: { type: "string", enum: ["DRAFT", "SUBMITTED", "AWARDED", "DECLINED"] },
    items: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["productId", "quantity", "unitPrice"],
        properties: {
          productId: { type: "integer", minimum: 1 },
          quantity: { type: "integer", minimum: 1 },
          unitPrice: { type: "number", minimum: 0 },
          notes: { type: "string" }
        }
      }
    }
  }
};

const documentEntityParamsSchema = {
  type: "object",
  required: ["module", "entityId"],
  additionalProperties: false,
  properties: {
    module: { type: "string", minLength: 1 },
    entityId: { type: "integer", minimum: 1 }
  }
};

const purchaseIdParamSchema = {
  type: "object",
  required: ["purchaseId"],
  additionalProperties: false,
  properties: {
    purchaseId: { type: "integer", minimum: 1 }
  }
};

const paymentIdParamSchema = {
  type: "object",
  required: ["paymentId"],
  additionalProperties: false,
  properties: {
    paymentId: { type: "integer", minimum: 1 }
  }
};

const documentCreateBodySchema = {
  type: "object",
  required: ["name", "originalName", "mimeType", "sizeBytes", "filePath"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 1 },
    originalName: { type: "string", minLength: 1 },
    mimeType: { type: "string", minLength: 1 },
    sizeBytes: { type: "integer", minimum: 1 },
    filePath: { type: "string", minLength: 1 },
    fileUrl: { type: "string", minLength: 1 },
    type: { type: "string" },
    linkedModule: { type: "string" },
    linkedEntityId: { type: "integer", minimum: 1 },
    description: { type: "string" },
    status: { type: "string" },
    metadata: { type: "object", additionalProperties: true }
  }
};

const documentUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    name: { type: "string", minLength: 1 },
    fileUrl: { type: "string", minLength: 1 },
    type: { type: "string" },
    linkedModule: { type: "string" },
    linkedEntityId: { type: "integer", minimum: 1 },
    description: { type: "string" },
    status: { type: "string" },
    metadata: { type: "object", additionalProperties: true }
  }
};

const budgetQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    project_id: { type: "integer", minimum: 1 },
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const budgetBodySchema = {
  type: "object",
  required: ["category", "period_start", "period_end", "amount"],
  additionalProperties: false,
  properties: {
    category: { type: "string", minLength: 1 },
    period_start: { type: "string", minLength: 1 },
    period_end: { type: "string", minLength: 1 },
    amount: { type: "number", minimum: 0 },
    name: { type: "string" },
    description: { type: "string" },
    status: { type: "string" }
  }
};

const budgetUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    category: { type: "string", minLength: 1 },
    period_start: { type: "string", minLength: 1 },
    period_end: { type: "string", minLength: 1 },
    amount: { type: "number", minimum: 0 },
    name: { type: "string" },
    description: { type: "string" },
    status: { type: "string" }
  }
};

const warehouseTransferBodySchema = {
  type: "object",
  required: ["from_warehouse_id", "to_warehouse_id", "items"],
  additionalProperties: false,
  properties: {
    from_warehouse_id: { type: "integer", minimum: 1 },
    to_warehouse_id: { type: "integer", minimum: 1 },
    items: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["productId", "quantity"],
        properties: {
          productId: { type: "integer", minimum: 1 },
          quantity: { type: "integer", minimum: 1 },
          unitPrice: { type: "number", minimum: 0 }
        }
      }
    },
    reason: { type: "string" }
  }
};

const internalTransferCreateBodySchema = {
  type: "object",
  required: ["fromWarehouseId", "toWarehouseId", "items"],
  additionalProperties: false,
  properties: {
    fromWarehouseId: { type: "integer", minimum: 1 },
    toWarehouseId: { type: "integer", minimum: 1 },
    items: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["productId", "quantity"],
        properties: {
          productId: { type: "integer", minimum: 1 },
          quantity: { type: "integer", minimum: 1 },
          unitPrice: { type: "number", minimum: 0 }
        }
      }
    },
    requestedBy: { type: "integer", minimum: 1 }
  }
};

const reportsTypeParamSchema = {
  type: "object",
  required: ["type"],
  additionalProperties: false,
  properties: {
    type: { type: "string", minLength: 1 }
  }
};

const searchQuerySchemaV2 = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 }
  }
};

const webhooksQuerySchema = paginationQuerySchema;

const integrationsQuerySchema = paginationQuerySchema;

// API Keys schemas
const apiKeysQuerySchema = paginationQuerySchema;

const apiKeyCreateBodySchema = {
  type: "object",
  required: ["name"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 2, maxLength: 255 },
    description: { type: ["string", "null"] },
    expiresAt: { type: ["string", "null"], format: "date-time" }
  }
};

const apiKeyUpdateBodySchema = {
  ...apiKeyCreateBodySchema,
  required: [],
  minProperties: 1
};

// Security module schemas
const roleIdParamSchema = {
  type: "object",
  required: ["roleId"],
  additionalProperties: false,
  properties: {
    roleId: { type: "integer", minimum: 1 }
  }
};

const userIdParamSchema = {
  type: "object",
  required: ["userId"],
  additionalProperties: false,
  properties: {
    userId: { type: "integer", minimum: 1 }
  }
};

const permissionIdParamSchema = {
  type: "object",
  required: ["permissionId"],
  additionalProperties: false,
  properties: {
    permissionId: { type: "integer", minimum: 1 }
  }
};

const roleCreateBodySchema = {
  type: "object",
  required: ["name"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 2, maxLength: 255 },
    description: { type: ["string", "null"] }
  }
};

const roleUpdateBodySchema = {
  ...roleCreateBodySchema,
  required: [],
  minProperties: 1
};

const permissionCreateBodySchema = {
  type: "object",
  required: ["resource", "action"],
  additionalProperties: false,
  properties: {
    resource: { type: "string", minLength: 2 },
    action: { type: "string", enum: ["read", "create", "update", "delete"] }
  }
};

const userRoleAssignSchema = {
  type: "object",
  required: [],
  additionalProperties: false,
  properties: {}
};

// Audit module schemas
const auditRecordBodySchema = {
  type: "object",
  required: ["entityType", "entityId", "action"],
  additionalProperties: false,
  properties: {
    entityType: { type: "string", minLength: 1 },
    entityId: { type: "integer", minimum: 1 },
    action: { type: "string", enum: ["CREATE", "UPDATE", "DELETE"] },
    changes: { type: ["object", "null"] }
  }
};

// Audit logs advanced query (with filters)
const auditLogsAdvancedQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    page: { type: "integer", minimum: 1 },
    limit: { type: "integer", minimum: 1, maximum: 500 },
    action: { type: ["string", "null"] },
    entity_type: { type: ["string", "null"] },
    user_id: { type: ["integer", "null"] },
    startDate: { type: ["string", "null"], format: "date" },
    endDate: { type: ["string", "null"], format: "date" }
  }
};

// Dashboard schemas
const dashboardMetricsQuerySchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    period: { type: "string", enum: ["DAY", "WEEK", "MONTH", "YEAR"] },
    startDate: { type: ["string", "null"], format: "date" },
    endDate: { type: ["string", "null"], format: "date" }
  }
};

// Compliance schemas
const complianceQuerySchema = paginationQuerySchema;

const complianceCheckBodySchema = {
  type: "object",
  required: ["name"],
  additionalProperties: false,
  properties: {
    name: { type: "string", minLength: 2 },
    description: { type: ["string", "null"] },
    status: { type: "string", enum: ["PENDING", "IN_PROGRESS", "COMPLETED"] }
  }
};

const supplierCreateBodySchema = {
  type: "object",
  required: ["code", "name"],
  additionalProperties: false,
  properties: {
    code: { type: "string", minLength: 4 },
    name: { type: "string", minLength: 2 },
    email: nullableString,
    phone: nullableString,
    address: nullableString
  }
};

const supplierUpdateBodySchema = {
  ...supplierCreateBodySchema,
  required: [],
  minProperties: 1
};

const stockEntryBodySchema = {
  type: "object",
  required: ["productId", "operation", "quantity", "reason"],
  additionalProperties: false,
  properties: {
    productId: { type: "integer", minimum: 1 },
    operation: { type: "string", enum: ["IN", "OUT"] },
    quantity: { type: "integer", minimum: 1 },
    referenceCode: nullableString,
    reason: { type: "string", minLength: 2 },
    metadata: { type: "object", additionalProperties: true }
  }
};

const purchaseItemSchema = {
  type: "object",
  required: ["productId", "quantity", "unitPrice"],
  additionalProperties: false,
  properties: {
    productId: { type: "integer", minimum: 1 },
    quantity: { type: "integer", minimum: 1 },
    unitPrice: { type: "number", minimum: 0 }
  }
};

const purchaseCreateBodySchema = {
  type: "object",
  required: ["reference", "supplierId", "items"],
  additionalProperties: false,
  properties: {
    reference: { type: "string", minLength: 8 },
    supplierId: { type: "integer", minimum: 1 },
    expectedDate: nullableString,
    notes: nullableString,
    items: {
      type: "array",
      minItems: 1,
      items: purchaseItemSchema
    }
  }
};

const purchaseUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    expectedDate: nullableString,
    notes: nullableString,
    status: {
      type: "string",
      enum: ["PENDING", "RECEIVED", "PARTIALLY_RECEIVED", "CANCELLED"]
    },
    items: {
      type: "array",
      minItems: 1,
      items: purchaseItemSchema
    }
  }
};

const purchaseReceiveBodySchema = {
  type: "object",
  required: ["items"],
  additionalProperties: false,
  properties: {
    items: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        required: ["itemId", "quantity"],
        additionalProperties: false,
        properties: {
          itemId: { type: "integer", minimum: 1 },
          quantity: { type: "integer", minimum: 1 }
        }
      }
    }
  }
};

const paymentCreateBodySchema = {
  type: "object",
  required: ["purchaseId", "amount", "method", "paidAt"],
  additionalProperties: false,
  properties: {
    reference: { type: ["string", "null"], minLength: 8 },
    purchaseId: { type: "integer", minimum: 1 },
    amount: { type: "number", exclusiveMinimum: 0 },
    method: { type: "string", enum: ["CASH", "BANK_TRANSFER", "MOBILE_MONEY", "CHEQUE"] },
    status: { type: "string", enum: ["PENDING", "COMPLETED", "CANCELLED"] },
    paidAt: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    notes: nullableString
  }
};

const paymentUpdateBodySchema = {
  type: "object",
  additionalProperties: false,
  minProperties: 1,
  properties: {
    amount: { type: "number", exclusiveMinimum: 0 },
    method: { type: "string", enum: ["CASH", "BANK_TRANSFER", "MOBILE_MONEY", "CHEQUE"] },
    status: { type: "string", enum: ["PENDING", "COMPLETED", "CANCELLED"] },
    paidAt: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    notes: nullableString
  }
};

const syncBatchBodySchema = {
  type: "object",
  required: ["changes", "deviceId", "clientVersion"],
  additionalProperties: false,
  properties: {
    deviceId: { type: "string", minLength: 8 },
    clientVersion: { type: "string", minLength: 1 },
    changes: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        required: ["operationId", "tableName", "operation", "payload", "originNode"],
        additionalProperties: false,
        properties: {
          operationId: { type: "string", minLength: 4 },
          tableName: {
            type: "string",
            enum: ["products", "suppliers", "stock_entries", "purchases", "payments"]
          },
          operation: { type: "string", enum: ["INSERT", "UPDATE", "DELETE"] },
          recordId: {
            anyOf: [{ type: "integer", minimum: 1 }, { type: "string", minLength: 1 }, { type: "null" }]
          },
          payload: { type: "object", additionalProperties: true },
          updatedAt: { type: "string" },
          originNode: { type: "string", minLength: 2 }
        }
      }
    }
  }
};

module.exports = {
  emptyQuerySchema,
  idParamSchema,
  paymentCreateBodySchema,
  paymentUpdateBodySchema,
  manufacturerCreateBodySchema,
  productCreateBodySchema,
  productIdParamSchema,
  productUpdateBodySchema,
  purchaseCreateBodySchema,
  purchaseReceiveBodySchema,
  purchaseUpdateBodySchema,
  stockEntryBodySchema,
  supplierCreateBodySchema,
  supplierUpdateBodySchema,
  syncBatchBodySchema,
  paginationQuerySchema,
  searchQuerySchema,
  auditLogsQuerySchema,
  alertQuerySchema,
  alertCreateBodySchema,
  alertUpdateBodySchema,
  jsonObjectSchema,
  quoteQuerySchema,
  reportQuerySchema,
  documentQuerySchema,
  documentEntityParamsSchema,
  purchaseIdParamSchema,
  paymentIdParamSchema,
  documentCreateBodySchema,
  documentUpdateBodySchema,
  warehouseTransferQuerySchema,
  internalTransferQuerySchema,
  stockDisposalQuerySchema,
  subscriptionCreateBodySchema,
  subscriptionUpdateBodySchema,
  quoteCreateBodySchema,
  quoteUpdateBodySchema,
  budgetQuerySchema,
  budgetBodySchema,
  budgetUpdateBodySchema,
  reportsTypeParamSchema,
  searchQuerySchemaV2,
  webhooksQuerySchema,
  integrationsQuerySchema,
  warehouseTransferBodySchema,
  internalTransferCreateBodySchema,
  apiKeysQuerySchema,
  apiKeyCreateBodySchema,
  apiKeyUpdateBodySchema,
  roleIdParamSchema,
  userIdParamSchema,
  permissionIdParamSchema,
  roleCreateBodySchema,
  roleUpdateBodySchema,
  permissionCreateBodySchema,
  userRoleAssignSchema,
  auditRecordBodySchema,
  auditLogsAdvancedQuerySchema,
  dashboardMetricsQuerySchema,
  complianceQuerySchema,
  complianceCheckBodySchema
};
