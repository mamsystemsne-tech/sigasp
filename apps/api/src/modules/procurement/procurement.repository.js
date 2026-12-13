'use strict';

const { Inject, Injectable } = require('@nestjs/common');
const { KNEX } = require('../../database/database.constants');

class ProcurementRepository {
  constructor(db) {
    this.db = db;
  }

  async createSupplier(payload, trx) {
    const [supplier] = await trx('procurement_suppliers')
      .insert({
        tenant_id: payload.tenantId,
        code: payload.code,
        name: payload.name,
        email: payload.email || null,
        phone: payload.phone || null,
        registration_number: payload.registrationNumber || null,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'code'])
      .ignore()
      .returning(['id']);
    if (!supplier) return null;
    return trx('procurement_suppliers')
      .select(
        'id',
        'code',
        'name',
        'email',
        'phone',
        'registration_number as registrationNumber',
        'is_active as isActive',
        'created_by as createdBy',
        'created_at as createdAt',
        'version',
        'updated_at as updatedAt',
      )
      .where({ tenant_id: payload.tenantId, id: supplier.id })
      .first();
  }

  findSupplier(tenantId, supplierId, trx, lock = false) {
    const query = trx('procurement_suppliers')
      .where({ tenant_id: tenantId, id: supplierId });
    if (lock) query.forUpdate();
    return query.first();
  }

  getSupplierPublic(tenantId, supplierId, trx) {
    return trx('procurement_suppliers')
      .select(
        'id',
        'code',
        'name',
        'email',
        'phone',
        'registration_number as registrationNumber',
        'is_active as isActive',
        'created_by as createdBy',
        'created_at as createdAt',
        'version',
        'updated_at as updatedAt',
      )
      .where({ tenant_id: tenantId, id: supplierId })
      .first();
  }

  async updateSupplier(tenantId, supplierId, expectedVersion, changes, trx) {
    const update = {
      version: trx.raw('?? + 1', ['version']),
      updated_at: trx.fn.now(),
    };
    if (Object.hasOwn(changes, 'name')) update.name = changes.name;
    if (Object.hasOwn(changes, 'email')) update.email = changes.email;
    if (Object.hasOwn(changes, 'phone')) update.phone = changes.phone;
    if (Object.hasOwn(changes, 'registrationNumber')) {
      update.registration_number = changes.registrationNumber;
    }
    if (Object.hasOwn(changes, 'isActive')) update.is_active = changes.isActive;

    const [updated] = await trx('procurement_suppliers')
      .where({ tenant_id: tenantId, id: supplierId, version: expectedVersion })
      .update(update)
      .returning(['id']);
    if (!updated) return null;

    return trx('procurement_suppliers')
      .select(
        'id',
        'code',
        'name',
        'email',
        'phone',
        'registration_number as registrationNumber',
        'is_active as isActive',
        'created_by as createdBy',
        'created_at as createdAt',
        'version',
        'updated_at as updatedAt',
      )
      .where({ tenant_id: tenantId, id: supplierId })
      .first();
  }

  findRequestByCode(tenantId, code, trx) {
    return trx('purchase_requests')
      .select('id')
      .where({ tenant_id: tenantId, code })
      .first();
  }

  findRequestByAwardIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('purchase_requests')
      .select('id', 'awarded_quote_id as awardedQuoteId')
      .where({ tenant_id: tenantId, award_idempotency_key: idempotencyKey })
      .first();
  }

  async listSuppliers(tenantId, filters, trx) {
    const applyFilters = (query) => {
      query.where('tenant_id', tenantId);
      if (filters.active !== undefined) query.andWhere('is_active', filters.active);
      if (filters.search) {
        query.andWhere((builder) => builder
          .whereILike('code', `%${filters.search}%`)
          .orWhereILike('name', `%${filters.search}%`)
          .orWhereILike('email', `%${filters.search}%`));
      }
      return query;
    };
    const countQuery = applyFilters(trx('procurement_suppliers'))
      .count({ total: 'id' })
      .first();
    const itemsQuery = applyFilters(trx('procurement_suppliers'))
      .select(
        'id',
        'code',
        'name',
        'email',
        'phone',
        'registration_number as registrationNumber',
        'is_active as isActive',
        'created_at as createdAt',
        'version',
        'updated_at as updatedAt',
      )
      .orderBy('code')
      .orderBy('id')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  findActiveProducts(tenantId, productIds, trx) {
    return trx('products')
      .select('id')
      .where({ tenant_id: tenantId, is_active: true })
      .whereNull('deleted_at')
      .whereIn('id', productIds);
  }

  findRequestByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('purchase_requests')
      .select('id')
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first();
  }

  findRequest(tenantId, requestId, trx, lock = false) {
    const query = trx('purchase_requests')
      .where({ tenant_id: tenantId, id: requestId });
    if (lock) query.forUpdate();
    return query.first();
  }

  async getRequest(tenantId, requestId, trx) {
    const request = await trx('purchase_requests as pr')
      .leftJoin('purchase_orders as po', function joinPurchaseOrder() {
        this.on('po.tenant_id', '=', 'pr.tenant_id').andOn('po.request_id', '=', 'pr.id');
      })
      .leftJoin('workflow_instances as wi', function joinWorkflowInstance() {
        this.on('wi.tenant_id', '=', 'pr.tenant_id')
          .andOn('wi.id', '=', 'pr.approval_instance_id');
      })
      .select(
        'pr.id',
        'pr.code',
        'pr.title',
        'pr.description',
        'pr.currency',
        'pr.required_by as requiredBy',
        'pr.status',
        'pr.idempotency_key as idempotencyKey',
        'pr.created_by as createdBy',
        'pr.approval_instance_id as approvalInstanceId',
        'wi.definition_id as approvalDefinitionId',
        'wi.state as approvalState',
        'pr.awarded_quote_id as awardedQuoteId',
        'po.id as purchaseOrderId',
        'po.order_number as purchaseOrderNumber',
        'pr.created_at as createdAt',
        'pr.updated_at as updatedAt',
      )
      .where({ 'pr.tenant_id': tenantId, 'pr.id': requestId })
      .first();
    if (!request) return null;
    request.lines = await trx('purchase_request_lines')
      .select(
        'id',
        'line_number as lineNumber',
        'product_id as productId',
        'description',
        'quantity',
        'unit',
        'estimated_unit_price as estimatedUnitPrice',
        'specifications',
      )
      .where({ tenant_id: tenantId, request_id: requestId })
      .orderBy('line_number');
    return request;
  }

  listRequestLines(tenantId, requestId, trx) {
    return trx('purchase_request_lines')
      .select('id', 'line_number as lineNumber', 'quantity', 'unit')
      .where({ tenant_id: tenantId, request_id: requestId })
      .orderBy('line_number');
  }

  async listRequests(tenantId, filters, trx) {
    const applyFilters = (query) => {
      query.where('pr.tenant_id', tenantId);
      if (filters.status) query.andWhere('pr.status', filters.status);
      if (filters.search) {
        query.andWhere((builder) => builder
          .whereILike('pr.code', `%${filters.search}%`)
          .orWhereILike('pr.title', `%${filters.search}%`));
      }
      return query;
    };
    const countQuery = applyFilters(trx('purchase_requests as pr'))
      .count({ total: 'pr.id' })
      .first();
    const itemsQuery = applyFilters(trx('purchase_requests as pr'))
      .leftJoin('workflow_instances as wi', function joinWorkflowInstance() {
        this.on('wi.tenant_id', '=', 'pr.tenant_id')
          .andOn('wi.id', '=', 'pr.approval_instance_id');
      })
      .select(
        'pr.id',
        'pr.code',
        'pr.title',
        'pr.currency',
        'pr.status',
        'wi.state as approvalState',
        'pr.created_by as createdBy',
        'pr.created_at as createdAt',
      )
      .orderBy('pr.created_at', 'desc')
      .orderBy('pr.id', 'desc')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  async createRequest(payload, trx) {
    const [request] = await trx('purchase_requests')
      .insert({
        tenant_id: payload.tenantId,
        code: payload.code,
        title: payload.title,
        description: payload.description,
        currency: payload.currency,
        required_by: payload.requiredBy || null,
        status: 'open',
        idempotency_key: payload.idempotencyKey,
        created_by: payload.createdBy,
      })
      .onConflict()
      .ignore()
      .returning(['id']);
    if (!request) return null;
    await trx('purchase_request_lines').insert(payload.lines.map((line, index) => ({
      tenant_id: payload.tenantId,
      request_id: request.id,
      line_number: index + 1,
      product_id: line.productId || null,
      description: line.description,
      quantity: line.quantity,
      unit: line.unit,
      estimated_unit_price: line.estimatedUnitPrice || null,
      specifications: line.specifications,
    })));
    return { id: request.id };
  }

  setApprovalInstance(tenantId, requestId, instanceId, trx) {
    return trx('purchase_requests')
      .where({
        tenant_id: tenantId,
        id: requestId,
        approval_instance_id: null,
      })
      .update({ approval_instance_id: instanceId, updated_at: trx.fn.now() })
      .returning(['id']);
  }

  findQuoteByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('procurement_quotes')
      .select('id')
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first();
  }

  findQuoteBySupplier(tenantId, requestId, supplierId, trx) {
    return trx('procurement_quotes')
      .select('id')
      .where({
        tenant_id: tenantId,
        request_id: requestId,
        supplier_id: supplierId,
      })
      .first();
  }

  async getQuote(tenantId, quoteId, trx) {
    const quote = await trx('procurement_quotes')
      .select(
        'id',
        'request_id as requestId',
        'supplier_id as supplierId',
        'quote_reference as quoteReference',
        'currency',
        'delivery_days as deliveryDays',
        'status',
        'idempotency_key as idempotencyKey',
        'created_by as createdBy',
        'awarded_at as awardedAt',
        'created_at as createdAt',
      )
      .where({ tenant_id: tenantId, id: quoteId })
      .first();
    if (!quote) return null;
    quote.lines = await trx('procurement_quote_lines')
      .select(
        'request_line_id as requestLineId',
        'unit_price as unitPrice',
        'notes',
      )
      .where({ tenant_id: tenantId, quote_id: quoteId })
      .orderBy('request_line_id');
    return quote;
  }

  async createQuote(payload, trx) {
    const [quote] = await trx('procurement_quotes')
      .insert({
        tenant_id: payload.tenantId,
        request_id: payload.requestId,
        supplier_id: payload.supplierId,
        quote_reference: payload.quoteReference,
        currency: payload.currency,
        delivery_days: payload.deliveryDays,
        status: 'submitted',
        idempotency_key: payload.idempotencyKey,
        created_by: payload.createdBy,
      })
      .onConflict()
      .ignore()
      .returning(['id']);
    if (!quote) return null;
    await trx('procurement_quote_lines').insert(payload.lines.map((line) => ({
      tenant_id: payload.tenantId,
      request_id: payload.requestId,
      quote_id: quote.id,
      request_line_id: line.requestLineId,
      unit_price: line.unitPrice,
      notes: line.notes,
    })));
    return this.getQuote(payload.tenantId, quote.id, trx);
  }

  findQuote(tenantId, requestId, quoteId, trx, lock = false) {
    const query = trx('procurement_quotes')
      .where({
        tenant_id: tenantId,
        request_id: requestId,
        id: quoteId,
      });
    if (lock) query.forUpdate();
    return query.first();
  }

  async listQuoteComparisons(tenantId, requestId, trx) {
    const rows = await trx('procurement_quotes as q')
      .join('procurement_quote_lines as ql', function joinQuoteLine() {
        this.on('ql.tenant_id', '=', 'q.tenant_id')
          .andOn('ql.quote_id', '=', 'q.id')
          .andOn('ql.request_id', '=', 'q.request_id');
      })
      .join('purchase_request_lines as rl', function joinRequestLine() {
        this.on('rl.tenant_id', '=', 'ql.tenant_id')
          .andOn('rl.request_id', '=', 'ql.request_id')
          .andOn('rl.id', '=', 'ql.request_line_id');
      })
      .leftJoin('procurement_suppliers as s', function joinSupplier() {
        this.on('s.tenant_id', '=', 'q.tenant_id')
          .andOn('s.id', '=', 'q.supplier_id');
      })
      .select(
        'q.id as quoteId',
        'q.supplier_id as supplierId',
        's.code as supplierCode',
        's.name as supplierName',
        'q.quote_reference as quoteReference',
        'q.currency',
        'q.delivery_days as deliveryDays',
        'q.status',
        trx.raw('SUM(rl.quantity * ql.unit_price) OVER (PARTITION BY q.id)::text as "totalAmount"'),
        'rl.id as requestLineId',
        'rl.line_number as lineNumber',
        'rl.description as description',
        'rl.quantity as quantity',
        'ql.unit_price as unitPrice',
        trx.raw('(rl.quantity * ql.unit_price)::text as "lineTotal"'),
      )
      .where({ 'q.tenant_id': tenantId, 'q.request_id': requestId })
      .orderBy('q.created_at')
      .orderBy('q.id')
      .orderBy('rl.line_number');
    return rows;
  }

  awardRequest(tenantId, requestId, quoteId, idempotencyKey, trx) {
    return trx('purchase_requests')
      .where({ tenant_id: tenantId, id: requestId, status: 'open' })
      .update({
        status: 'awarded',
        awarded_quote_id: quoteId,
        award_idempotency_key: idempotencyKey,
        updated_at: trx.fn.now(),
      })
      .returning(['id']);
  }

  async createPurchaseOrder(payload, trx) {
    const [order] = await trx('purchase_orders')
      .insert({
        tenant_id: payload.tenantId,
        request_id: payload.requestId,
        quote_id: payload.quoteId,
        supplier_id: payload.supplierId,
        order_number: payload.orderNumber,
        currency: payload.currency,
        total_amount: payload.totalAmount,
        idempotency_key: payload.idempotencyKey,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'request_id'])
      .ignore()
      .returning(['id']);
    if (!order) return null;

    const lines = await trx('purchase_request_lines as rl')
      .join('procurement_quote_lines as ql', function joinQuoteLine() {
          this.on('ql.tenant_id', '=', 'rl.tenant_id')
            .andOn('ql.request_id', '=', 'rl.request_id')
            .andOn('ql.request_line_id', '=', 'rl.id');
        })
        .select(
          'rl.id as requestLineId',
          'rl.product_id as productId',
          'rl.line_number as lineNumber',
          'rl.description',
          'rl.quantity',
          'rl.unit',
          'ql.unit_price as unitPrice',
        )
        .where({
          'rl.tenant_id': payload.tenantId,
          'rl.request_id': payload.requestId,
          'ql.quote_id': payload.quoteId,
        })
        .orderBy('rl.line_number');
    await trx('purchase_order_lines').insert(lines.map((line) => ({
      tenant_id: payload.tenantId,
      purchase_order_id: order.id,
      request_line_id: line.requestLineId,
      product_id: line.productId,
      line_number: line.lineNumber,
      description: line.description,
      quantity: line.quantity,
      unit: line.unit,
      unit_price: line.unitPrice,
    })));
    return this.getPurchaseOrder(payload.tenantId, order.id, trx);
  }

  getQuoteTotal(tenantId, requestId, quoteId, trx) {
    return trx('procurement_quote_lines as ql')
      .join('purchase_request_lines as rl', function joinRequestLine() {
        this.on('rl.tenant_id', '=', 'ql.tenant_id')
          .andOn('rl.request_id', '=', 'ql.request_id')
          .andOn('rl.id', '=', 'ql.request_line_id');
      })
      .where({
        'ql.tenant_id': tenantId,
        'ql.request_id': requestId,
        'ql.quote_id': quoteId,
      })
      .sum({ total: trx.raw('ROUND(rl.quantity * ql.unit_price, 2)') })
      .first();
  }

  async getPurchaseOrder(tenantId, orderId, trx) {
    const order = await trx('purchase_orders as po')
      .join('procurement_quotes as q', function joinQuote() {
        this.on('q.tenant_id', '=', 'po.tenant_id')
          .andOn('q.request_id', '=', 'po.request_id')
          .andOn('q.id', '=', 'po.quote_id');
      })
      .join('procurement_suppliers as s', function joinSupplier() {
        this.on('s.tenant_id', '=', 'po.tenant_id').andOn('s.id', '=', 'po.supplier_id');
      })
      .select(
        'po.id',
        'po.request_id as requestId',
        'po.quote_id as quoteId',
        'po.supplier_id as supplierId',
        's.code as supplierCode',
        's.name as supplierName',
        'po.order_number as orderNumber',
        'po.currency',
        'po.total_amount as totalAmount',
        'po.idempotency_key as idempotencyKey',
        'po.created_by as createdBy',
        'po.created_at as createdAt',
      )
      .where({ 'po.tenant_id': tenantId, 'po.id': orderId })
      .first();
    if (!order) return null;
    order.lines = await this.getPurchaseOrderLines(tenantId, orderId, trx);
    return order;
  }

  getPurchaseOrderLines(tenantId, orderId, trx) {
    return trx('purchase_order_lines')
      .select(
        'id',
        'request_line_id as requestLineId',
        'product_id as productId',
        'line_number as lineNumber',
        'description',
        'quantity',
        'unit',
        'unit_price as unitPrice',
      )
      .where({ tenant_id: tenantId, purchase_order_id: orderId })
      .orderBy('line_number');
  }

  findPurchaseOrder(tenantId, orderId, trx, lock = false) {
    const query = trx('purchase_orders')
      .where({ tenant_id: tenantId, id: orderId });
    if (lock) query.forUpdate();
    return query.first();
  }

  async listPurchaseOrders(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('tenant_id', tenantId);
      if (filters.requestId) query.andWhere('request_id', filters.requestId);
      return query;
    };
    const countQuery = conditions(trx('purchase_orders')).count({ total: 'id' }).first();
    const itemsQuery = conditions(trx('purchase_orders'))
      .select(
        'id',
        'request_id as requestId',
        'quote_id as quoteId',
        'supplier_id as supplierId',
        'order_number as orderNumber',
        'currency',
        'total_amount as totalAmount',
        'created_at as createdAt',
      )
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  lockPurchaseOrderLines(tenantId, orderId, lineIds, trx) {
    return trx('purchase_order_lines')
      .select(
        'id',
        'quantity',
        'unit_price',
        'request_line_id',
        'product_id as productId',
        'unit',
      )
      .where({ tenant_id: tenantId, purchase_order_id: orderId })
      .whereIn('id', lineIds)
      .orderBy('id')
      .forUpdate();
  }

  async createReceipt(payload, trx) {
    const [receipt] = await trx('purchase_receipts')
      .insert({
        tenant_id: payload.tenantId,
        purchase_order_id: payload.purchaseOrderId,
        receipt_number: payload.receiptNumber,
        received_on: payload.receivedOn,
        idempotency_key: payload.idempotencyKey,
        notes: payload.notes,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'idempotency_key'])
      .ignore()
      .returning(['id']);
    if (!receipt) return null;
    return this.getReceipt(payload.tenantId, receipt.id, trx);
  }

  createReceiptLines(payload, trx) {
    return trx('purchase_receipt_lines').insert(payload.lines.map((line) => ({
      tenant_id: payload.tenantId,
      receipt_id: payload.receiptId,
      purchase_order_id: payload.purchaseOrderId,
      purchase_order_line_id: line.purchaseOrderLineId,
      quantity_received: line.quantityReceived,
      stock_entry_id: line.stockEntryId,
    })));
  }

  findReceiptByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('purchase_receipts')
      .select('id')
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first();
  }

  async getReceipt(tenantId, receiptId, trx) {
    const receipt = await trx('purchase_receipts')
      .select(
        'id',
        'purchase_order_id as purchaseOrderId',
        'receipt_number as receiptNumber',
        trx.raw('received_on::text as ??', ['receivedOn']),
        'idempotency_key as idempotencyKey',
        'notes',
        'created_by as createdBy',
        'created_at as createdAt',
      )
      .where({ tenant_id: tenantId, id: receiptId })
      .first();
    if (!receipt) return null;
    receipt.lines = await trx('purchase_receipt_lines as receipt_line')
      .leftJoin('stock_entries as stock_entry', function joinStockEntry() {
        this.on('stock_entry.tenant_id', '=', 'receipt_line.tenant_id')
          .andOn('stock_entry.id', '=', 'receipt_line.stock_entry_id');
      })
      .select(
        'receipt_line.id',
        'receipt_line.purchase_order_line_id as purchaseOrderLineId',
        'receipt_line.quantity_received as quantityReceived',
        'receipt_line.stock_entry_id as stockEntryId',
        'stock_entry.location_id as locationId',
        'stock_entry.lot_id as lotId',
      )
      .where({
        'receipt_line.tenant_id': tenantId,
        'receipt_line.receipt_id': receiptId,
      })
      .orderBy('receipt_line.purchase_order_line_id');
    return receipt;
  }

  getReceivedQuantities(tenantId, orderLineIds, trx) {
    return trx('purchase_receipt_lines')
      .select('purchase_order_line_id as purchaseOrderLineId')
      .sum({ quantityReceived: 'quantity_received' })
      .where({ tenant_id: tenantId })
      .whereIn('purchase_order_line_id', orderLineIds)
      .groupBy('purchase_order_line_id');
  }

  getInvoicedQuantities(tenantId, orderLineIds, trx) {
    return trx('supplier_invoice_lines as il')
      .join('supplier_invoices as i', function joinInvoice() {
        this.on('i.tenant_id', '=', 'il.tenant_id').andOn('i.id', '=', 'il.invoice_id');
      })
      .select('il.purchase_order_line_id as purchaseOrderLineId')
      .sum({ quantityInvoiced: 'il.quantity_invoiced' })
      .where({ 'il.tenant_id': tenantId })
      .whereIn('il.purchase_order_line_id', orderLineIds)
      .whereIn('i.status', ['matched', 'exception_accepted'])
      .groupBy('il.purchase_order_line_id');
  }

  async listReceipts(tenantId, filters, trx) {
    const query = trx('purchase_receipts')
      .where({ tenant_id: tenantId });
    if (filters.purchaseOrderId) query.andWhere('purchase_order_id', filters.purchaseOrderId);
    const countQuery = query.clone().count({ total: 'id' }).first();
    const itemsQuery = query.clone()
      .select(
        'id',
        'purchase_order_id as purchaseOrderId',
        'receipt_number as receiptNumber',
        trx.raw('received_on::text as ??', ['receivedOn']),
        'created_at as createdAt',
      )
      .orderBy('received_on', 'desc')
      .orderBy('id', 'desc')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  async createSupplierInvoice(payload, trx, invoiceId) {
    const [invoice] = await trx('supplier_invoices')
      .insert({
        id: invoiceId,
        tenant_id: payload.tenantId,
        purchase_order_id: payload.purchaseOrderId,
        supplier_id: payload.supplierId,
        invoice_number: payload.invoiceNumber,
        invoice_date: payload.invoiceDate,
        currency: payload.currency,
        total_amount: payload.totalAmount,
        status: payload.status,
        idempotency_key: payload.idempotencyKey,
        exception_approval_instance_id: payload.exceptionApprovalInstanceId,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'idempotency_key'])
      .ignore()
      .returning(['id']);
    if (!invoice) return null;
    await trx('supplier_invoice_lines').insert(payload.lines.map((line) => ({
      tenant_id: payload.tenantId,
      invoice_id: invoice.id,
      purchase_order_id: payload.purchaseOrderId,
      purchase_order_line_id: line.purchaseOrderLineId,
      quantity_invoiced: line.quantityInvoiced,
      unit_price: line.unitPrice,
      line_amount: line.lineAmount,
    })));
    return this.getSupplierInvoice(payload.tenantId, invoice.id, trx);
  }

  findInvoiceByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('supplier_invoices')
      .select('id')
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first();
  }

  async getSupplierInvoice(tenantId, invoiceId, trx, { lock = false } = {}) {
    const invoiceQuery = trx('supplier_invoices as i')
      .leftJoin('workflow_instances as wi', function joinApproval() {
        this.on('wi.tenant_id', '=', 'i.tenant_id')
          .andOn('wi.id', '=', 'i.exception_approval_instance_id');
      })
      .select(
        'i.id',
        'i.purchase_order_id as purchaseOrderId',
        'i.supplier_id as supplierId',
        'i.invoice_number as invoiceNumber',
        trx.raw('i.invoice_date::text as ??', ['invoiceDate']),
        'i.currency',
        'i.total_amount as totalAmount',
        'i.status',
        'i.idempotency_key as idempotencyKey',
        'i.exception_approval_instance_id as exceptionApprovalInstanceId',
        'wi.definition_id as exceptionApprovalDefinitionId',
        'wi.state as exceptionApprovalState',
        'i.accepted_by as acceptedBy',
        'i.accepted_at as acceptedAt',
        'i.created_by as createdBy',
        'i.created_at as createdAt',
      )
      .where({ 'i.tenant_id': tenantId, 'i.id': invoiceId })
    if (lock) invoiceQuery.forUpdate('i');
    const invoice = await invoiceQuery.first();
    if (!invoice) return null;
    invoice.lines = await trx('supplier_invoice_lines as il')
      .join('purchase_order_lines as pol', function joinOrderLine() {
        this.on('pol.tenant_id', '=', 'il.tenant_id')
          .andOn('pol.purchase_order_id', '=', 'il.purchase_order_id')
          .andOn('pol.id', '=', 'il.purchase_order_line_id');
      })
      .select(
        'il.id',
        'il.purchase_order_line_id as purchaseOrderLineId',
        'pol.line_number as lineNumber',
        'pol.description',
        'il.quantity_invoiced as quantityInvoiced',
        'il.unit_price as unitPrice',
        'il.line_amount as lineAmount',
        'pol.unit_price as orderedUnitPrice',
      )
      .where({ 'il.tenant_id': tenantId, 'il.invoice_id': invoiceId })
      .orderBy('pol.line_number');
    return invoice;
  }

  async listSupplierInvoices(tenantId, filters, trx) {
    const query = trx('supplier_invoices')
      .where({ tenant_id: tenantId });
    if (filters.purchaseOrderId) query.andWhere('purchase_order_id', filters.purchaseOrderId);
    if (filters.status) query.andWhere('status', filters.status);
    const countQuery = query.clone().count({ total: 'id' }).first();
    const itemsQuery = query.clone()
      .select(
        'id',
        'purchase_order_id as purchaseOrderId',
        'supplier_id as supplierId',
        'invoice_number as invoiceNumber',
        trx.raw('invoice_date::text as ??', ['invoiceDate']),
        'currency',
        'total_amount as totalAmount',
        'status',
        'exception_approval_instance_id as exceptionApprovalInstanceId',
        'created_at as createdAt',
      )
      .orderBy('invoice_date', 'desc')
      .orderBy('id', 'desc')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  acceptSupplierInvoiceException(tenantId, invoiceId, userId, trx) {
    return trx('supplier_invoices')
      .where({
        tenant_id: tenantId,
        id: invoiceId,
        status: 'exception_pending',
      })
      .update({
        status: 'exception_accepted',
        accepted_by: userId,
        accepted_at: trx.fn.now(),
      })
      .returning(['id']);
  }

  updateQuoteStatus(tenantId, requestId, quoteId, status, trx) {
    return trx('procurement_quotes')
      .where({
        tenant_id: tenantId,
        request_id: requestId,
        id: quoteId,
        status: 'submitted',
      })
      .update({
        status,
        ...(status === 'awarded' ? { awarded_at: trx.fn.now() } : {}),
      })
      .returning(['id']);
  }

  rejectOtherQuotes(tenantId, requestId, awardedQuoteId, trx) {
    return trx('procurement_quotes')
      .where({ tenant_id: tenantId, request_id: requestId, status: 'submitted' })
      .whereNot({ id: awardedQuoteId })
      .update({ status: 'rejected' })
      .returning(['id']);
  }

  recordAudit(payload, trx) {
    return trx('audit_logs').insert({
      tenant_id: payload.tenantId,
      actor_user_id: payload.actorUserId,
      action: payload.action,
      entity_type: payload.entityType,
      entity_id: payload.entityId,
      metadata: JSON.stringify(payload.metadata),
    });
  }
}

Inject(KNEX)(ProcurementRepository, undefined, 0);
Injectable()(ProcurementRepository);

module.exports = { ProcurementRepository };
