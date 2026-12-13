'use strict';

const {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} = require('@nestjs/common');
const { isDeepStrictEqual } = require('node:util');
const { randomUUID } = require('node:crypto');
const { TransactionService } = require('../../database/transaction.service');
const { WorkflowService } = require('../workflow/workflow.service');
const { StockService } = require('../stock/stock.service');
const { ProcurementRepository } = require('./procurement.repository');
const {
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
  listSupplierInvoicesSchema,
  uuidSchema,
} = require('./procurement.schemas');

function decimalUnits(value) {
  return BigInt(String(value).replace('.', ''));
}

function amountMinorUnits(quantity, unitPrice) {
  return (decimalUnits(quantity) * decimalUnits(unitPrice) + 50000n) / 100000n;
}

function formatMinorUnits(minorUnits) {
  return `${minorUnits / 100n}.${String(minorUnits % 100n).padStart(2, '0')}`;
}

class ProcurementService {
  constructor(procurementRepository, transactionService, workflowService, stockService) {
    this.procurementRepository = procurementRepository;
    this.transactionService = transactionService;
    this.workflowService = workflowService;
    this.stockService = stockService;
  }

  async createSupplier(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const supplier = createSupplierSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const created = await this.procurementRepository.createSupplier({
        ...supplier,
        tenantId: tenant,
        createdBy,
      }, trx);
      if (!created) {
        throw new ConflictException({
          code: 'PROCUREMENT_SUPPLIER_CODE_ALREADY_EXISTS',
          message: 'Un fournisseur utilise déjà ce code dans ce tenant.',
        });
      }
      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'procurement.supplier.created',
        entityType: 'procurement_supplier',
        entityId: created.id,
        metadata: { code: created.code },
      }, trx);
      return created;
    });
  }

  async listSuppliers(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listSuppliersSchema.parse(query);
    return this.transactionService.runForTenant(
      tenant,
      async (trx) => {
        const result = await this.procurementRepository.listSuppliers(tenant, filters, trx);
        return {
          ...result,
          page: filters.page,
          pageSize: filters.pageSize,
          totalPages: Math.ceil(result.totalItems / filters.pageSize),
        };
      },
      { isolationLevel: 'repeatable read', readOnly: true },
    );
  }

  async updateSupplier(tenantId, userId, supplierId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const actor = userId == null ? null : uuidSchema.parse(userId);
    const id = uuidSchema.parse(supplierId);
    const input = updateSupplierSchema.parse(payload);
    const { expectedVersion, ...changes } = input;

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const current = await this.procurementRepository.findSupplier(tenant, id, trx, true);
      if (!current) {
        throw new NotFoundException({
          code: 'PROCUREMENT_SUPPLIER_NOT_FOUND',
          message: 'Fournisseur introuvable dans ce tenant.',
        });
      }
      if (current.version !== expectedVersion) {
        throw new ConflictException({
          code: 'PROCUREMENT_SUPPLIER_VERSION_CONFLICT',
          message: 'Le fournisseur a changé depuis son chargement. Rechargez-le avant de modifier.',
        });
      }

      const updated = await this.procurementRepository.updateSupplier(
        tenant,
        id,
        expectedVersion,
        changes,
        trx,
      );
      if (!updated) {
        throw new ConflictException({
          code: 'PROCUREMENT_SUPPLIER_VERSION_CONFLICT',
          message: 'Le fournisseur a changé depuis son chargement. Rechargez-le avant de modifier.',
        });
      }
      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId: actor,
        action: 'procurement.supplier.updated',
        entityType: 'procurement_supplier',
        entityId: id,
        metadata: { fields: Object.keys(changes).sort(), version: updated.version },
      }, trx);
      return updated;
    });
  }

  async deactivateSupplier(tenantId, userId, supplierId, query) {
    const tenant = uuidSchema.parse(tenantId);
    const actor = userId == null ? null : uuidSchema.parse(userId);
    const id = uuidSchema.parse(supplierId);
    const { expectedVersion } = deactivateSupplierSchema.parse(query);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const current = await this.procurementRepository.findSupplier(tenant, id, trx, true);
      if (!current) {
        throw new NotFoundException({
          code: 'PROCUREMENT_SUPPLIER_NOT_FOUND',
          message: 'Fournisseur introuvable dans ce tenant.',
        });
      }
      if (!current.is_active) {
        return this.procurementRepository.getSupplierPublic(tenant, id, trx);
      }
      if (current.version !== expectedVersion) {
        throw new ConflictException({
          code: 'PROCUREMENT_SUPPLIER_VERSION_CONFLICT',
          message: 'Le fournisseur a changé depuis son chargement. Rechargez-le avant de désactiver.',
        });
      }

      const updated = await this.procurementRepository.updateSupplier(
        tenant,
        id,
        expectedVersion,
        { isActive: false },
        trx,
      );
      if (!updated) {
        throw new ConflictException({
          code: 'PROCUREMENT_SUPPLIER_VERSION_CONFLICT',
          message: 'Le fournisseur a changé depuis son chargement. Rechargez-le avant de désactiver.',
        });
      }
      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId: actor,
        action: 'procurement.supplier.deactivated',
        entityType: 'procurement_supplier',
        entityId: id,
        metadata: { version: updated.version },
      }, trx);
      return updated;
    });
  }

  async createRequest(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const request = createRequestSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const existing = await this.procurementRepository.findRequestByIdempotencyKey(
        tenant,
        request.idempotencyKey,
        trx,
      );
      if (existing) {
        return this.resolveRequestReplay(
          await this.procurementRepository.getRequest(tenant, existing.id, trx),
          request,
          createdBy,
        );
      }

      const products = [...new Set(request.lines
        .map((line) => line.productId)
        .filter(Boolean))];
      if (products.length) {
        const found = await this.procurementRepository.findActiveProducts(tenant, products, trx);
        if (found.length !== products.length) {
          throw new NotFoundException({
            code: 'PROCUREMENT_PRODUCT_NOT_FOUND',
            message: 'Un produit de la demande est introuvable ou inactif.',
          });
        }
      }

      const created = await this.procurementRepository.createRequest({
        ...request,
        tenantId: tenant,
        createdBy,
      }, trx);
      if (!created) {
        const replay = await this.procurementRepository.findRequestByIdempotencyKey(
          tenant,
          request.idempotencyKey,
          trx,
        );
        if (replay) {
          return this.resolveRequestReplay(
            await this.procurementRepository.getRequest(tenant, replay.id, trx),
            request,
            createdBy,
          );
        }
        const codeConflict = await this.procurementRepository.findRequestByCode(
          tenant,
          request.code,
          trx,
        );
        if (codeConflict) {
          throw new ConflictException({
            code: 'PROCUREMENT_REQUEST_CODE_ALREADY_EXISTS',
            message: 'Une demande utilise déjà ce code dans ce tenant.',
          });
        }
        throw new ConflictException({
          code: 'PROCUREMENT_REQUEST_CREATE_CONFLICT',
          message: 'La demande n’a pas pu être créée après un conflit concurrent.',
        });
      }

      if (request.approvalDefinitionId) {
        const instance = await this.workflowService.createInstanceInTransaction(
          tenant,
          createdBy,
          {
            definitionId: request.approvalDefinitionId,
            subjectType: 'PURCHASE_REQUEST',
            subjectId: created.id,
            idempotencyKey: randomUUID(),
            metadata: { source: 'procurement.request', code: request.code },
          },
          trx,
          { allowPurchaseRequest: true },
        );
        const linked = await this.procurementRepository.setApprovalInstance(
          tenant,
          created.id,
          instance.id,
          trx,
        );
        if (!linked.length) {
          throw new ConflictException({
            code: 'PROCUREMENT_APPROVAL_LINK_CONFLICT',
            message: 'L’instance d’approbation n’a pas pu être associée à la demande.',
          });
        }
      }

      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'procurement.request.created',
        entityType: 'purchase_request',
        entityId: created.id,
        metadata: {
          code: request.code,
          lineCount: request.lines.length,
          approvalDefinitionId: request.approvalDefinitionId || null,
        },
      }, trx);
      return this.procurementRepository.getRequest(tenant, created.id, trx);
    });
  }

  async listRequests(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listRequestsSchema.parse(query);
    return this.transactionService.runForTenant(
      tenant,
      async (trx) => {
        const result = await this.procurementRepository.listRequests(tenant, filters, trx);
        return {
          ...result,
          page: filters.page,
          pageSize: filters.pageSize,
          totalPages: Math.ceil(result.totalItems / filters.pageSize),
        };
      },
      { isolationLevel: 'repeatable read', readOnly: true },
    );
  }

  async getRequest(tenantId, requestId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(requestId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const request = await this.procurementRepository.getRequest(tenant, id, trx);
      if (!request) {
        throw new NotFoundException({
          code: 'PROCUREMENT_REQUEST_NOT_FOUND',
          message: 'Demande d’achat introuvable.',
        });
      }
      return request;
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async createQuote(tenantId, userId, requestId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = userId == null ? null : uuidSchema.parse(userId);
    const id = uuidSchema.parse(requestId);
    const quote = createQuoteSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const replay = await this.procurementRepository.findQuoteByIdempotencyKey(
        tenant,
        quote.idempotencyKey,
        trx,
      );
      if (replay) {
        return this.resolveQuoteReplay(
          await this.procurementRepository.getQuote(tenant, replay.id, trx),
          id,
          quote,
          actorUserId,
        );
      }

      const request = await this.procurementRepository.findRequest(tenant, id, trx, true);
      if (!request) {
        throw new NotFoundException({
          code: 'PROCUREMENT_REQUEST_NOT_FOUND',
          message: 'Demande d’achat introuvable.',
        });
      }
      if (request.status !== 'open') {
        throw new ConflictException({
          code: 'PROCUREMENT_REQUEST_NOT_OPEN',
          message: 'Les offres ne peuvent être ajoutées qu’à une demande ouverte.',
        });
      }
      if (quote.currency !== request.currency) {
        throw new ConflictException({
          code: 'PROCUREMENT_CURRENCY_MISMATCH',
          message: 'La devise de l’offre doit correspondre à celle de la demande.',
        });
      }
      const supplier = await this.procurementRepository.findSupplier(
        tenant,
        quote.supplierId,
        trx,
        true,
      );
      if (!supplier || !supplier.is_active) {
        throw new NotFoundException({
          code: 'PROCUREMENT_SUPPLIER_NOT_FOUND',
          message: 'Fournisseur introuvable ou inactif.',
        });
      }

      const requestLines = await this.procurementRepository.listRequestLines(tenant, id, trx);
      const expectedLineIds = requestLines.map((line) => line.id).sort();
      const quotedLineIds = quote.lines.map((line) => line.requestLineId).sort();
      if (!isDeepStrictEqual(expectedLineIds, quotedLineIds)) {
        throw new ConflictException({
          code: 'PROCUREMENT_QUOTE_LINES_INCOMPLETE',
          message: 'L’offre doit contenir exactement toutes les lignes de la demande.',
        });
      }

      const created = await this.procurementRepository.createQuote({
        ...quote,
        tenantId: tenant,
        requestId: id,
        createdBy: actorUserId,
      }, trx);
      if (!created) {
        const concurrentReplay = await this.procurementRepository.findQuoteByIdempotencyKey(
          tenant,
          quote.idempotencyKey,
          trx,
        );
        if (concurrentReplay) {
          return this.resolveQuoteReplay(
            await this.procurementRepository.getQuote(tenant, concurrentReplay.id, trx),
            id,
            quote,
            actorUserId,
          );
        }
        const supplierQuote = await this.procurementRepository.findQuoteBySupplier(
          tenant,
          id,
          quote.supplierId,
          trx,
        );
        throw new ConflictException({
          code: supplierQuote
            ? 'PROCUREMENT_SUPPLIER_ALREADY_QUOTED'
            : 'PROCUREMENT_QUOTE_REFERENCE_ALREADY_EXISTS',
          message: supplierQuote
            ? 'Ce fournisseur a déjà soumis une offre pour cette demande.'
            : 'La référence d’offre est déjà utilisée par ce fournisseur.',
        });
      }

      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'procurement.quote.created',
        entityType: 'procurement_quote',
        entityId: created.id,
        metadata: {
          requestId: id,
          supplierId: quote.supplierId,
          lineCount: quote.lines.length,
          currency: quote.currency,
        },
      }, trx);
      return created;
    });
  }

  async getQuoteComparison(tenantId, requestId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(requestId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const request = await this.procurementRepository.findRequest(tenant, id, trx);
      if (!request) {
        throw new NotFoundException({
          code: 'PROCUREMENT_REQUEST_NOT_FOUND',
          message: 'Demande d’achat introuvable.',
        });
      }
      const rows = await this.procurementRepository.listQuoteComparisons(tenant, id, trx);
      const quotesById = new Map();
      for (const row of rows) {
        let comparison = quotesById.get(row.quoteId);
        if (!comparison) {
          comparison = {
            id: row.quoteId,
            supplierId: row.supplierId,
            supplierCode: row.supplierCode,
            supplierName: row.supplierName,
            quoteReference: row.quoteReference,
            currency: row.currency,
            deliveryDays: row.deliveryDays,
            status: row.status,
            totalAmount: row.totalAmount,
            lines: [],
          };
          quotesById.set(row.quoteId, comparison);
        }
        comparison.lines.push({
          requestLineId: row.requestLineId,
          lineNumber: row.lineNumber,
          description: row.description,
          quantity: row.quantity,
          unitPrice: row.unitPrice,
          lineTotal: row.lineTotal,
        });
      }
      return {
        requestId: id,
        currency: request.currency,
        quotes: [...quotesById.values()],
      };
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async awardQuote(tenantId, userId, requestId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = userId == null ? null : uuidSchema.parse(userId);
    const id = uuidSchema.parse(requestId);
    const award = awardQuoteSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const request = await this.procurementRepository.findRequest(tenant, id, trx, true);
      if (!request) {
        throw new NotFoundException({
          code: 'PROCUREMENT_REQUEST_NOT_FOUND',
          message: 'Demande d’achat introuvable.',
        });
      }
      if (request.status === 'awarded') {
        if (request.award_idempotency_key !== award.idempotencyKey
          || request.awarded_quote_id !== award.quoteId) {
          throw new ConflictException({
            code: 'IDEMPOTENCY_KEY_REUSED',
            message: 'La demande a déjà été attribuée avec un autre payload.',
          });
        }
        return this.procurementRepository.getRequest(tenant, id, trx);
      }

      const previousAward = await this.procurementRepository.findRequestByAwardIdempotencyKey(
        tenant,
        award.idempotencyKey,
        trx,
      );
      if (previousAward) {
        throw new ConflictException({
          code: 'IDEMPOTENCY_KEY_REUSED',
          message: 'La clé d’idempotence est déjà associée à une autre attribution.',
        });
      }

      if (request.approval_instance_id) {
        const approval = await this.workflowService.getInstanceInTransaction(
          tenant,
          request.approval_instance_id,
          trx,
          true,
        );
        if (approval.state !== 'approved') {
          throw new ConflictException({
            code: 'PROCUREMENT_APPROVAL_REQUIRED',
            message: 'La demande doit être approuvée avant l’attribution d’une offre.',
          });
        }
      }

      const quote = await this.procurementRepository.findQuote(
        tenant,
        id,
        award.quoteId,
        trx,
        true,
      );
      if (!quote || quote.status !== 'submitted') {
        throw new NotFoundException({
          code: 'PROCUREMENT_QUOTE_NOT_FOUND',
          message: 'Offre introuvable ou non attribuable pour cette demande.',
        });
      }

      let updatedRequest;
      try {
        updatedRequest = await this.procurementRepository.awardRequest(
          tenant,
          id,
          quote.id,
          award.idempotencyKey,
          trx,
        );
      } catch (error) {
        if (error.code !== '23505'
          || error.constraint !== 'purchase_requests_tenant_award_idempotency_unique') {
          throw error;
        }
        throw new ConflictException({
          code: 'IDEMPOTENCY_KEY_REUSED',
          message: 'La clé d’idempotence est déjà associée à une autre attribution.',
        });
      }
      if (!updatedRequest.length) {
        throw new ConflictException({
          code: 'PROCUREMENT_REQUEST_NOT_OPEN',
          message: 'La demande a déjà quitté son état ouvert.',
        });
      }
      const updatedQuote = await this.procurementRepository.updateQuoteStatus(
        tenant,
        id,
        quote.id,
        'awarded',
        trx,
      );
      if (!updatedQuote.length) {
        throw new ConflictException({
          code: 'PROCUREMENT_QUOTE_NOT_SUBMITTED',
          message: 'L’offre a déjà été traitée.',
        });
      }
      const rejectedQuotes = await this.procurementRepository.rejectOtherQuotes(
        tenant,
        id,
        quote.id,
        trx,
      );
      const quoteTotal = await this.procurementRepository.getQuoteTotal(
        tenant,
        id,
        quote.id,
        trx,
      );
      const purchaseOrder = await this.procurementRepository.createPurchaseOrder({
        tenantId: tenant,
        requestId: id,
        quoteId: quote.id,
        supplierId: quote.supplier_id,
        orderNumber: `PO-${randomUUID()}`,
        currency: request.currency,
        totalAmount: quoteTotal.total,
        idempotencyKey: award.idempotencyKey,
        createdBy: actorUserId,
      }, trx);
      if (!purchaseOrder) {
        throw new ConflictException({
          code: 'PROCUREMENT_ORDER_ALREADY_EXISTS',
          message: 'Une commande existe déjà pour cette demande attribuée.',
        });
      }
      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'procurement.order.issued',
        entityType: 'purchase_order',
        entityId: purchaseOrder.id,
        metadata: {
          requestId: id,
          quoteId: quote.id,
          supplierId: quote.supplier_id,
          currency: request.currency,
          totalAmount: purchaseOrder.totalAmount,
        },
      }, trx);
      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'procurement.request.awarded',
        entityType: 'purchase_request',
        entityId: id,
        metadata: {
          quoteId: quote.id,
          supplierId: quote.supplier_id,
          rejectedQuoteIds: rejectedQuotes.map((rejected) => rejected.id),
        },
      }, trx);
      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'procurement.quote.awarded',
        entityType: 'procurement_quote',
        entityId: quote.id,
        metadata: { requestId: id, supplierId: quote.supplier_id },
      }, trx);
      return this.procurementRepository.getRequest(tenant, id, trx);
    });
  }

  async listPurchaseOrders(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listPurchaseOrdersSchema.parse(query);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.procurementRepository.listPurchaseOrders(tenant, filters, trx);
      return {
        ...result,
        page: filters.page,
        pageSize: filters.pageSize,
        totalPages: Math.ceil(result.totalItems / filters.pageSize),
      };
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async getPurchaseOrder(tenantId, orderId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(orderId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const order = await this.procurementRepository.getPurchaseOrder(tenant, id, trx);
      if (!order) {
        throw new NotFoundException({
          code: 'PROCUREMENT_ORDER_NOT_FOUND',
          message: 'Commande fournisseur introuvable.',
        });
      }
      return order;
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async createReceipt(tenantId, userId, orderId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = userId == null ? null : uuidSchema.parse(userId);
    const id = uuidSchema.parse(orderId);
    const receipt = createReceiptSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const replay = await this.procurementRepository.findReceiptByIdempotencyKey(
        tenant,
        receipt.idempotencyKey,
        trx,
      );
      if (replay) {
        return this.resolveReceiptReplay(
          await this.procurementRepository.getReceipt(tenant, replay.id, trx),
          id,
          receipt,
          actorUserId,
        );
      }

      const order = await this.procurementRepository.findPurchaseOrder(tenant, id, trx, true);
      if (!order) {
        throw new NotFoundException({
          code: 'PROCUREMENT_ORDER_NOT_FOUND',
          message: 'Commande fournisseur introuvable.',
        });
      }
      const lineIds = receipt.lines.map((line) => line.purchaseOrderLineId).sort();
      const orderLines = await this.procurementRepository.lockPurchaseOrderLines(
        tenant,
        id,
        lineIds,
        trx,
      );
      if (orderLines.length !== lineIds.length) {
        throw new NotFoundException({
          code: 'PROCUREMENT_ORDER_LINE_NOT_FOUND',
          message: 'Une ligne de commande est introuvable.',
        });
      }
      const existing = await this.procurementRepository.getReceivedQuantities(
        tenant,
        lineIds,
        trx,
      );
      const receivedByLine = new Map(existing.map((row) => [
        row.purchaseOrderLineId,
        decimalUnits(row.quantityReceived),
      ]));
      const orderedByLine = new Map(orderLines.map((line) => [
        line.id,
        decimalUnits(line.quantity),
      ]));
      const orderLineById = new Map(orderLines.map((line) => [line.id, line]));
      for (const line of receipt.lines) {
        const received = (receivedByLine.get(line.purchaseOrderLineId) || 0n)
          + decimalUnits(line.quantityReceived);
        if (received > orderedByLine.get(line.purchaseOrderLineId)) {
          throw new ConflictException({
            code: 'PROCUREMENT_RECEIPT_EXCEEDS_ORDER',
            message: 'La quantité réceptionnée dépasserait la quantité commandée.',
          });
        }
      }
      for (const line of receipt.lines) {
        const orderLine = orderLineById.get(line.purchaseOrderLineId);
        if (!orderLine.productId) {
          if (line.locationId || line.lotId) {
            throw new BadRequestException({
              code: 'PROCUREMENT_NON_STOCK_LINE_HAS_STOCK_TARGET',
              message: 'Une ligne sans produit ne peut cibler un emplacement ou un lot.',
            });
          }
          continue;
        }
        if (!line.locationId) {
          throw new BadRequestException({
            code: 'PROCUREMENT_STOCK_LOCATION_REQUIRED',
            message: 'Un emplacement est requis pour chaque ligne stockable.',
          });
        }
        const quantityInMilliUnits = decimalUnits(line.quantityReceived);
        if (quantityInMilliUnits % 1000n !== 0n) {
          throw new BadRequestException({
            code: 'PROCUREMENT_STOCK_QUANTITY_NOT_INTEGER',
            message: 'Le stock accepte uniquement des quantités entières; aucun arrondi n’est appliqué.',
          });
        }
        if (quantityInMilliUnits / 1000n > 2147483647n) {
          throw new BadRequestException({
            code: 'PROCUREMENT_STOCK_QUANTITY_OUT_OF_RANGE',
            message: 'La quantité dépasse la capacité du ledger Stock.',
          });
        }
      }

      const created = await this.procurementRepository.createReceipt({
        ...receipt,
        tenantId: tenant,
        purchaseOrderId: id,
        createdBy: actorUserId,
      }, trx);
      if (!created) {
        const concurrentReplay = await this.procurementRepository.findReceiptByIdempotencyKey(
          tenant,
          receipt.idempotencyKey,
          trx,
        );
        if (concurrentReplay) {
          return this.resolveReceiptReplay(
            await this.procurementRepository.getReceipt(tenant, concurrentReplay.id, trx),
            id,
            receipt,
            actorUserId,
          );
        }
        throw new ConflictException({
          code: 'PROCUREMENT_RECEIPT_NUMBER_EXISTS',
          message: 'Le numéro de réception est déjà utilisé.',
        });
      }
      const stockEntriesByOrderLine = new Map();
      for (const line of receipt.lines) {
        const orderLine = orderLineById.get(line.purchaseOrderLineId);
        if (!orderLine.productId) continue;

        const quantity = Number(decimalUnits(line.quantityReceived) / 1000n);
        const entry = await this.stockService.recordMovementInTransaction(
          tenant,
          actorUserId,
          {
            productId: orderLine.productId,
            locationId: line.locationId,
            lotId: line.lotId,
            operation: 'IN',
            quantity,
            referenceCode: receipt.receiptNumber,
            reason: `Réception achat ${receipt.receiptNumber}`,
            idempotencyKey: randomUUID(),
            metadata: {
              source: 'procurement.receipt',
              receiptId: created.id,
              purchaseOrderLineId: line.purchaseOrderLineId,
            },
          },
          trx,
          { expectedUnit: orderLine.unit, requirePhysicalLocation: true },
        );
        stockEntriesByOrderLine.set(line.purchaseOrderLineId, entry.id);
      }
      await this.procurementRepository.createReceiptLines({
        tenantId: tenant,
        receiptId: created.id,
        purchaseOrderId: id,
        lines: receipt.lines.map((line) => ({
          ...line,
          stockEntryId: stockEntriesByOrderLine.get(line.purchaseOrderLineId) || null,
        })),
      }, trx);
      const recordedReceipt = await this.procurementRepository.getReceipt(
        tenant,
        created.id,
        trx,
      );
      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'procurement.receipt.recorded',
        entityType: 'purchase_receipt',
        entityId: created.id,
        metadata: {
          purchaseOrderId: id,
          lineCount: recordedReceipt.lines.length,
          receiptNumber: created.receiptNumber,
        },
      }, trx);
      return recordedReceipt;
    });
  }

  async listReceipts(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listReceiptsSchema.parse(query);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.procurementRepository.listReceipts(tenant, filters, trx);
      return {
        ...result,
        page: filters.page,
        pageSize: filters.pageSize,
        totalPages: Math.ceil(result.totalItems / filters.pageSize),
      };
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async createSupplierInvoice(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = userId == null ? null : uuidSchema.parse(userId);
    const invoice = createSupplierInvoiceSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const replay = await this.procurementRepository.findInvoiceByIdempotencyKey(
        tenant,
        invoice.idempotencyKey,
        trx,
      );
      if (replay) {
        return this.resolveSupplierInvoiceReplay(
          await this.procurementRepository.getSupplierInvoice(tenant, replay.id, trx),
          invoice,
          actorUserId,
        );
      }

      const order = await this.procurementRepository.findPurchaseOrder(
        tenant,
        invoice.purchaseOrderId,
        trx,
        true,
      );
      if (!order) {
        throw new NotFoundException({
          code: 'PROCUREMENT_ORDER_NOT_FOUND',
          message: 'Commande fournisseur introuvable.',
        });
      }
      if (invoice.currency !== order.currency) {
        throw new ConflictException({
          code: 'PROCUREMENT_INVOICE_CURRENCY_MISMATCH',
          message: 'La devise de la facture doit correspondre à la commande.',
        });
      }
      const lineIds = invoice.lines.map((line) => line.purchaseOrderLineId).sort();
      const orderLines = await this.procurementRepository.lockPurchaseOrderLines(
        tenant,
        invoice.purchaseOrderId,
        lineIds,
        trx,
      );
      if (orderLines.length !== lineIds.length) {
        throw new NotFoundException({
          code: 'PROCUREMENT_ORDER_LINE_NOT_FOUND',
          message: 'Une ligne de commande est introuvable.',
        });
      }

      const receivedRows = await this.procurementRepository.getReceivedQuantities(
        tenant,
        lineIds,
        trx,
      );
      const invoicedRows = await this.procurementRepository.getInvoicedQuantities(
        tenant,
        lineIds,
        trx,
      );
      const receivedByLine = new Map(receivedRows.map((row) => [
        row.purchaseOrderLineId,
        decimalUnits(row.quantityReceived),
      ]));
      const invoicedByLine = new Map(invoicedRows.map((row) => [
        row.purchaseOrderLineId,
        decimalUnits(row.quantityInvoiced),
      ]));
      const orderedByLine = new Map(orderLines.map((line) => [line.id, line]));
      let totalMinorUnits = 0n;
      let exactMatch = true;
      const preparedLines = invoice.lines.map((line) => {
        const ordered = orderedByLine.get(line.purchaseOrderLineId);
        const quantity = decimalUnits(line.quantityInvoiced);
        if (line.unitPrice !== ordered.unit_price
          || quantity + (invoicedByLine.get(line.purchaseOrderLineId) || 0n)
            > (receivedByLine.get(line.purchaseOrderLineId) || 0n)) {
          exactMatch = false;
        }
        const lineAmount = amountMinorUnits(line.quantityInvoiced, line.unitPrice);
        totalMinorUnits += lineAmount;
        return { ...line, lineAmount: formatMinorUnits(lineAmount) };
      });

      if (exactMatch && invoice.exceptionApprovalDefinitionId) {
        throw new ConflictException({
          code: 'PROCUREMENT_UNEXPECTED_EXCEPTION_APPROVAL',
          message: 'Une facture rapprochée exactement ne nécessite pas d’exception.',
        });
      }
      if (!exactMatch && !invoice.exceptionApprovalDefinitionId) {
        throw new ConflictException({
          code: 'PROCUREMENT_INVOICE_EXCEPTION_WORKFLOW_REQUIRED',
          message: 'Tout écart exige un workflow d’approbation configuré.',
        });
      }

      const invoiceId = randomUUID();
      const status = exactMatch ? 'matched' : 'exception_pending';
      const exceptionApproval = invoice.exceptionApprovalDefinitionId
        ? await this.workflowService.createInstanceInTransaction(
          tenant,
          actorUserId,
          {
            definitionId: invoice.exceptionApprovalDefinitionId,
            subjectType: 'SUPPLIER_INVOICE',
            subjectId: invoiceId,
            idempotencyKey: `invoice-exception:${invoice.idempotencyKey}`,
            metadata: {
              purchaseOrderId: order.id,
              invoiceNumber: invoice.invoiceNumber,
              varianceType: 'price_or_received_quantity',
            },
          },
          trx,
          { allowSupplierInvoice: true },
        )
        : null;

      const created = await this.procurementRepository.createSupplierInvoice({
        ...invoice,
        tenantId: tenant,
        supplierId: order.supplier_id,
        status,
        totalAmount: formatMinorUnits(totalMinorUnits),
        exceptionApprovalInstanceId: exceptionApproval ? exceptionApproval.id : null,
        createdBy: actorUserId,
        lines: preparedLines,
      }, trx, invoiceId);
      if (!created) {
        const concurrentReplay = await this.procurementRepository.findInvoiceByIdempotencyKey(
          tenant,
          invoice.idempotencyKey,
          trx,
        );
        if (concurrentReplay) {
          return this.resolveSupplierInvoiceReplay(
            await this.procurementRepository.getSupplierInvoice(
              tenant,
              concurrentReplay.id,
              trx,
            ),
            invoice,
            actorUserId,
          );
        }
        throw new ConflictException({
          code: 'PROCUREMENT_INVOICE_NUMBER_EXISTS',
          message: 'Cette référence de facture existe déjà pour ce fournisseur.',
        });
      }
      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: status === 'matched'
          ? 'procurement.invoice.matched'
          : 'procurement.invoice.exception_pending',
        entityType: 'supplier_invoice',
        entityId: created.id,
        metadata: {
          purchaseOrderId: order.id,
          supplierId: order.supplier_id,
          currency: invoice.currency,
          totalAmount: created.totalAmount,
          exceptionApprovalInstanceId: created.exceptionApprovalInstanceId,
        },
      }, trx);
      return created;
    });
  }

  async listSupplierInvoices(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listSupplierInvoicesSchema.parse(query);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.procurementRepository.listSupplierInvoices(tenant, filters, trx);
      return {
        ...result,
        page: filters.page,
        pageSize: filters.pageSize,
        totalPages: Math.ceil(result.totalItems / filters.pageSize),
      };
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async getSupplierInvoice(tenantId, invoiceId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(invoiceId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const invoice = await this.procurementRepository.getSupplierInvoice(tenant, id, trx);
      if (!invoice) {
        throw new NotFoundException({
          code: 'PROCUREMENT_INVOICE_NOT_FOUND',
          message: 'Facture fournisseur introuvable.',
        });
      }
      return invoice;
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async acceptSupplierInvoiceException(tenantId, userId, invoiceId) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = uuidSchema.parse(userId);
    const id = uuidSchema.parse(invoiceId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const invoice = await this.procurementRepository.getSupplierInvoice(tenant, id, trx);
      if (!invoice) {
        throw new NotFoundException({
          code: 'PROCUREMENT_INVOICE_NOT_FOUND',
          message: 'Facture fournisseur introuvable.',
        });
      }
      if (invoice.status === 'exception_accepted') return invoice;
      if (invoice.status !== 'exception_pending') {
        throw new ConflictException({
          code: 'PROCUREMENT_INVOICE_NOT_EXCEPTION',
          message: 'Cette facture ne comporte pas d’écart à accepter.',
        });
      }
      const approval = await this.workflowService.getInstanceInTransaction(
        tenant,
        invoice.exceptionApprovalInstanceId,
        trx,
        true,
      );
      if (approval.state !== 'approved') {
        throw new ConflictException({
          code: 'PROCUREMENT_INVOICE_APPROVAL_REQUIRED',
          message: 'Le workflow d’exception doit être approuvé avant acceptation.',
        });
      }
      const accepted = await this.procurementRepository.acceptSupplierInvoiceException(
        tenant,
        id,
        actorUserId,
        trx,
      );
      if (!accepted.length) {
        throw new ConflictException({
          code: 'PROCUREMENT_INVOICE_STATE_CHANGED',
          message: 'La facture a changé pendant son traitement.',
        });
      }
      await this.procurementRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'procurement.invoice.exception_accepted',
        entityType: 'supplier_invoice',
        entityId: id,
        metadata: {
          exceptionApprovalInstanceId: invoice.exceptionApprovalInstanceId,
        },
      }, trx);
      return this.procurementRepository.getSupplierInvoice(tenant, id, trx);
    });
  }

  resolveReceiptReplay(existing, orderId, requested, createdBy) {
    const existingLines = (existing?.lines || [])
      .map((line) => ({
        purchaseOrderLineId: line.purchaseOrderLineId,
        quantityReceived: line.quantityReceived,
        locationId: line.locationId || null,
        lotId: line.lotId || null,
      }))
      .sort((left, right) => left.purchaseOrderLineId.localeCompare(right.purchaseOrderLineId));
    const requestedLines = requested.lines
      .map((line) => ({
        purchaseOrderLineId: line.purchaseOrderLineId,
        quantityReceived: line.quantityReceived,
        locationId: line.locationId || null,
        lotId: line.lotId || null,
      }))
      .sort((left, right) => left.purchaseOrderLineId.localeCompare(right.purchaseOrderLineId));
    const matches = existing
      && existing.purchaseOrderId === orderId
      && existing.receiptNumber === requested.receiptNumber
      && existing.receivedOn === requested.receivedOn
      && existing.notes === requested.notes
      && existing.createdBy === createdBy
      && isDeepStrictEqual(existingLines, requestedLines);
    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à une autre réception.',
      });
    }
    return existing;
  }

  resolveSupplierInvoiceReplay(existing, requested, createdBy) {
    const existingLines = (existing?.lines || [])
      .map((line) => ({
        purchaseOrderLineId: line.purchaseOrderLineId,
        quantityInvoiced: line.quantityInvoiced,
        unitPrice: line.unitPrice,
      }))
      .sort((left, right) => left.purchaseOrderLineId.localeCompare(right.purchaseOrderLineId));
    const requestedLines = requested.lines
      .map((line) => ({
        purchaseOrderLineId: line.purchaseOrderLineId,
        quantityInvoiced: line.quantityInvoiced,
        unitPrice: line.unitPrice,
      }))
      .sort((left, right) => left.purchaseOrderLineId.localeCompare(right.purchaseOrderLineId));
    const matches = existing
      && existing.purchaseOrderId === requested.purchaseOrderId
      && existing.invoiceNumber === requested.invoiceNumber
      && existing.invoiceDate === requested.invoiceDate
      && existing.currency === requested.currency
      && existing.exceptionApprovalDefinitionId
        === (requested.exceptionApprovalDefinitionId || null)
      && existing.createdBy === createdBy
      && isDeepStrictEqual(existingLines, requestedLines);
    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à une autre facture.',
      });
    }
    return existing;
  }

  resolveRequestReplay(existing, request, createdBy) {
    const existingLines = (existing?.lines || []).map((line) => ({
      productId: line.productId,
      description: line.description,
      quantity: line.quantity,
      unit: line.unit,
      estimatedUnitPrice: line.estimatedUnitPrice,
      specifications: line.specifications,
    }));
    const requestedLines = request.lines.map((line) => ({
      productId: line.productId || null,
      description: line.description,
      quantity: line.quantity,
      unit: line.unit,
      estimatedUnitPrice: line.estimatedUnitPrice || null,
      specifications: line.specifications,
    }));
    const matches = existing
      && existing.code === request.code
      && existing.title === request.title
      && existing.description === request.description
      && existing.currency === request.currency
      && existing.requiredBy === (request.requiredBy || null)
      && existing.createdBy === createdBy
      && (existing.approvalDefinitionId || null) === (request.approvalDefinitionId || null)
      && isDeepStrictEqual(existingLines, requestedLines);
    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à une autre demande.',
      });
    }
    return existing;
  }

  resolveQuoteReplay(existing, requestId, quote, createdBy) {
    const existingLines = (existing?.lines || [])
      .map((line) => ({
        requestLineId: line.requestLineId,
        unitPrice: line.unitPrice,
        notes: line.notes,
      }))
      .sort((left, right) => left.requestLineId.localeCompare(right.requestLineId));
    const requestedLines = quote.lines
      .map((line) => ({
        requestLineId: line.requestLineId,
        unitPrice: line.unitPrice,
        notes: line.notes,
      }))
      .sort((left, right) => left.requestLineId.localeCompare(right.requestLineId));
    const matches = existing
      && existing.requestId === requestId
      && existing.supplierId === quote.supplierId
      && existing.quoteReference === quote.quoteReference
      && existing.currency === quote.currency
      && existing.deliveryDays === quote.deliveryDays
      && existing.createdBy === createdBy
      && isDeepStrictEqual(existingLines, requestedLines);
    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à une autre offre.',
      });
    }
    return existing;
  }
}

Inject(ProcurementRepository)(ProcurementService, undefined, 0);
Inject(TransactionService)(ProcurementService, undefined, 1);
Inject(WorkflowService)(ProcurementService, undefined, 2);
Inject(StockService)(ProcurementService, undefined, 3);
Injectable()(ProcurementService);

module.exports = { ProcurementService };
