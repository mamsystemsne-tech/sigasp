'use strict';

const { Inject, Injectable } = require('@nestjs/common');
const { KNEX } = require('../../database/database.constants');

class FinanceRepository {
  constructor(db) {
    this.db = db;
  }

  async createAccount(payload, trx) {
    const [account] = await trx('finance_accounts')
      .insert({
        tenant_id: payload.tenantId,
        code: payload.code,
        name: payload.name,
        account_type: payload.accountType,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'code'])
      .ignore()
      .returning(['id']);
    return account ? this.findAccount(payload.tenantId, account.id, trx) : null;
  }

  findAccount(tenantId, accountId, trx) {
    return trx('finance_accounts')
      .select(
        'id',
        'tenant_id',
        'code',
        'name',
        'account_type as accountType',
        'is_active as isActive',
        'created_by as createdBy',
        'created_at as createdAt',
      )
      .where({ tenant_id: tenantId, id: accountId })
      .first();
  }

  findAccountByCode(tenantId, code, trx) {
    return trx('finance_accounts')
      .where({ tenant_id: tenantId, code })
      .first(['id']);
  }

  async listAccounts(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('tenant_id', tenantId);
      if (filters.accountType) query.andWhere('account_type', filters.accountType);
      if (filters.active !== undefined) query.andWhere('is_active', filters.active);
      return query;
    };
    const countQuery = conditions(trx('finance_accounts')).count({ total: 'id' }).first();
    const itemsQuery = conditions(trx('finance_accounts'))
      .select(
        'id',
        'code',
        'name',
        'account_type as accountType',
        'is_active as isActive',
        'created_at as createdAt',
      )
      .orderBy('code')
      .orderBy('id')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
  }

  async createBudget(payload, trx) {
    const [budget] = await trx('finance_budgets')
      .insert({
        tenant_id: payload.tenantId,
        code: payload.code,
        name: payload.name,
        account_id: payload.accountId,
        period_start: payload.periodStart,
        period_end: payload.periodEnd,
        amount: payload.amount,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'code'])
      .ignore()
      .returning(['id']);
    return budget ? this.getBudget(payload.tenantId, budget.id, trx) : null;
  }

  findBudgetByCode(tenantId, code, trx) {
    return trx('finance_budgets')
      .where({ tenant_id: tenantId, code })
      .first(['id']);
  }

  findOverlappingBudget(tenantId, accountId, periodStart, periodEnd, trx) {
    return trx('finance_budgets')
      .select('id')
      .where({ tenant_id: tenantId, account_id: accountId })
      .andWhere('period_start', '<=', periodEnd)
      .andWhere('period_end', '>=', periodStart)
      .first();
  }

  getBudget(tenantId, budgetId, trx) {
    return trx('finance_budgets')
      .select(
        'id',
        'tenant_id',
        'code',
        'name',
        'account_id as accountId',
        trx.raw('period_start::text as ??', ['periodStart']),
        trx.raw('period_end::text as ??', ['periodEnd']),
        'amount',
        'created_by as createdBy',
        'created_at as createdAt',
      )
      .where({ tenant_id: tenantId, id: budgetId })
      .first();
  }

  listBudgets(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('b.tenant_id', tenantId);
      if (filters.accountId) query.andWhere('b.account_id', filters.accountId);
      if (filters.from) query.andWhere('b.period_end', '>=', filters.from);
      if (filters.to) query.andWhere('b.period_start', '<=', filters.to);
      return query;
    };
    const countQuery = conditions(trx('finance_budgets as b'))
      .count({ total: 'b.id' })
      .first();
    const itemsQuery = conditions(trx('finance_budgets as b'))
      .leftJoin('finance_journal_lines as jl', function joinBudgetLines() {
        this.on('jl.tenant_id', '=', 'b.tenant_id').andOn('jl.budget_id', '=', 'b.id');
      })
      .leftJoin('finance_journal_entries as je', function joinPostedEntries() {
        this.on('je.tenant_id', '=', 'jl.tenant_id')
          .andOn('je.id', '=', 'jl.journal_entry_id')
          .andOn('je.status', '=', trx.raw('?', ['posted']));
      })
      .select(
        'b.id',
        'b.code',
        'b.name',
        'b.account_id as accountId',
        trx.raw('b.period_start::text as ??', ['periodStart']),
        trx.raw('b.period_end::text as ??', ['periodEnd']),
        'b.amount',
        trx.raw(
          'COALESCE(SUM(CASE WHEN je.id IS NULL THEN 0 ELSE jl.debit - jl.credit END), 0)::numeric(18, 2) as ??',
          ['actualAmount'],
        ),
        trx.raw(
          '(b.amount - COALESCE(SUM(CASE WHEN je.id IS NULL THEN 0 ELSE jl.debit - jl.credit END), 0))::numeric(18, 2) as ??',
          ['availableAmount'],
        ),
      )
      .groupBy('b.id')
      .orderBy('b.period_start', 'desc')
      .orderBy('b.code')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    return Promise.all([countQuery, itemsQuery]).then(([countRow, items]) => ({
      items,
      totalItems: Number(countRow.total),
    }));
  }

  lockAccounts(tenantId, accountIds, trx) {
    return trx('finance_accounts')
      .select('id', 'is_active', 'account_type')
      .where({ tenant_id: tenantId })
      .whereIn('id', accountIds)
      .orderBy('id')
      .forUpdate();
  }

  lockBudget(tenantId, budgetId, trx) {
    return trx('finance_budgets')
      .select('id', 'account_id', 'amount')
      .where({ tenant_id: tenantId, id: budgetId })
      .forUpdate()
      .first();
  }

  findEntryByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('finance_journal_entries')
      .select(
        'id',
        'tenant_id',
        trx.raw('transaction_date::text as ??', ['transactionDate']),
        'currency',
        'description',
        'idempotency_key as idempotencyKey',
        'status',
        'created_by as createdBy',
        'created_at as createdAt',
        'posted_at as postedAt',
      )
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first();
  }

  async createJournalEntry(payload, trx) {
    const [entry] = await trx('finance_journal_entries')
      .insert({
        tenant_id: payload.tenantId,
        transaction_date: payload.transactionDate,
        currency: payload.currency,
        description: payload.description,
        idempotency_key: payload.idempotencyKey,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'idempotency_key'])
      .ignore()
      .returning(['id']);
    if (!entry) return null;

    await trx('finance_journal_lines').insert(payload.lines.map((line, index) => ({
      tenant_id: payload.tenantId,
      journal_entry_id: entry.id,
      account_id: line.accountId,
      budget_id: line.budgetId || null,
      line_number: index + 1,
      debit: line.debit,
      credit: line.credit,
      description: line.description,
    })));
    await trx('finance_journal_entries')
      .where({ tenant_id: payload.tenantId, id: entry.id, status: 'draft' })
      .update({ status: 'posted', posted_at: trx.fn.now() });
    return this.getJournalEntry(payload.tenantId, entry.id, trx);
  }

  async getJournalEntry(tenantId, entryId, trx) {
    const entry = await trx('finance_journal_entries')
      .select(
        'id',
        'tenant_id',
        trx.raw('transaction_date::text as ??', ['transactionDate']),
        'currency',
        'description',
        'idempotency_key as idempotencyKey',
        'status',
        'created_by as createdBy',
        'created_at as createdAt',
        'posted_at as postedAt',
      )
      .where({ tenant_id: tenantId, id: entryId })
      .first();
    if (!entry) return null;
    entry.lines = await this.getJournalLines(tenantId, entryId, trx);
    return entry;
  }

  getJournalLines(tenantId, entryId, trx) {
    return trx('finance_journal_lines')
      .join('finance_accounts', function joinTenantAccount() {
        this.on('finance_accounts.id', '=', 'finance_journal_lines.account_id')
          .andOn('finance_accounts.tenant_id', '=', 'finance_journal_lines.tenant_id');
      })
      .select(
        'finance_journal_lines.id',
        'finance_journal_lines.line_number as lineNumber',
        'finance_journal_lines.account_id as accountId',
        'finance_journal_lines.budget_id as budgetId',
        'finance_accounts.code as accountCode',
        'finance_accounts.name as accountName',
        'finance_journal_lines.debit',
        'finance_journal_lines.credit',
        'finance_journal_lines.description',
      )
      .where({
        'finance_journal_lines.tenant_id': tenantId,
        'finance_journal_lines.journal_entry_id': entryId,
      })
      .orderBy('finance_journal_lines.line_number');
  }

  async listJournalEntries(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('tenant_id', tenantId);
      if (filters.from) query.andWhere('transaction_date', '>=', filters.from);
      if (filters.to) query.andWhere('transaction_date', '<=', filters.to);
      if (filters.currency) query.andWhere('currency', filters.currency);
      return query;
    };
    const countQuery = conditions(trx('finance_journal_entries')).count({ total: 'id' }).first();
    const itemsQuery = conditions(trx('finance_journal_entries'))
      .select(
        'id',
        trx.raw('transaction_date::text as ??', ['transactionDate']),
        'currency',
        'description',
        'status',
        'created_by as createdBy',
        'created_at as createdAt',
        'posted_at as postedAt',
      )
      .orderBy('transaction_date', 'desc')
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    const lineRows = items.length
      ? await trx('finance_journal_lines')
        .join('finance_accounts', function joinTenantAccount() {
          this.on('finance_accounts.id', '=', 'finance_journal_lines.account_id')
            .andOn('finance_accounts.tenant_id', '=', 'finance_journal_lines.tenant_id');
        })
        .select(
          'finance_journal_lines.journal_entry_id as journalEntryId',
          'finance_journal_lines.line_number as lineNumber',
          'finance_journal_lines.account_id as accountId',
          'finance_journal_lines.budget_id as budgetId',
          'finance_accounts.code as accountCode',
          'finance_accounts.name as accountName',
          'finance_journal_lines.debit',
          'finance_journal_lines.credit',
          'finance_journal_lines.description',
        )
        .where({ 'finance_journal_lines.tenant_id': tenantId })
        .whereIn('finance_journal_lines.journal_entry_id', items.map((item) => item.id))
        .orderBy('finance_journal_lines.line_number')
      : [];
    const linesByEntry = new Map(items.map((item) => [item.id, []]));
    for (const line of lineRows) linesByEntry.get(line.journalEntryId).push(line);
    return {
      items: items.map((item) => ({ ...item, lines: linesByEntry.get(item.id) })),
      totalItems: Number(countRow.total),
    };
  }

  findPaymentByIdempotencyKey(tenantId, idempotencyKey, trx) {
    return trx('finance_payments')
      .where({ tenant_id: tenantId, idempotency_key: idempotencyKey })
      .first(['id', 'tenant_id']);
  }

  findPayment(tenantId, paymentId, trx, { lock = false } = {}) {
    const query = trx('finance_payments')
      .select(
        'id',
        'tenant_id',
        'direction',
        trx.raw('paid_on::text as ??', ['paidOn']),
        'currency',
        'amount',
        'description',
        'reference',
        'cash_account_id as cashAccountId',
        'counter_account_id as counterAccountId',
        'budget_id as budgetId',
        'journal_entry_id as journalEntryId',
        'idempotency_key as idempotencyKey',
        'status',
        'reversal_entry_id as reversalEntryId',
        'reversal_idempotency_key as reversalIdempotencyKey',
        'reversal_reason as reversalReason',
        trx.raw('reversal_date::text as ??', ['reversalDate']),
        'reversed_by as reversedBy',
        'created_by as createdBy',
        'created_at as createdAt',
      )
      .where({ tenant_id: tenantId, id: paymentId });
    if (lock) query.forUpdate();
    return query.first();
  }

  async createPayment(payload, trx) {
    const [payment] = await trx('finance_payments')
      .insert({
        tenant_id: payload.tenantId,
        direction: payload.direction,
        paid_on: payload.paidOn,
        currency: payload.currency,
        amount: payload.amount,
        description: payload.description,
        reference: payload.reference || null,
        cash_account_id: payload.cashAccountId,
        counter_account_id: payload.counterAccountId,
        budget_id: payload.budgetId || null,
        journal_entry_id: payload.journalEntryId,
        idempotency_key: payload.idempotencyKey,
        created_by: payload.createdBy,
      })
      .onConflict(['tenant_id', 'idempotency_key'])
      .ignore()
      .returning(['id']);
    return payment ? this.getPayment(payload.tenantId, payment.id, trx) : null;
  }

  async getPayment(tenantId, paymentId, trx) {
    const payment = await this.findPayment(tenantId, paymentId, trx);
    if (!payment) return null;
    payment.journalEntry = await this.getJournalEntry(tenantId, payment.journalEntryId, trx);
    if (payment.reversalEntryId) {
      payment.reversalEntry = await this.getJournalEntry(
        tenantId,
        payment.reversalEntryId,
        trx,
      );
    }
    return payment;
  }

  async reversePayment(payload, trx) {
    const updated = await trx('finance_payments')
      .where({
        tenant_id: payload.tenantId,
        id: payload.paymentId,
        status: 'posted',
      })
      .update({
        status: 'reversed',
        reversal_entry_id: payload.reversalEntryId,
        reversal_idempotency_key: payload.reversalIdempotencyKey,
        reversal_reason: payload.reversalReason,
        reversal_date: payload.reversalDate,
        reversed_by: payload.reversedBy,
      });
    return updated ? this.getPayment(payload.tenantId, payload.paymentId, trx) : null;
  }

  async listPayments(tenantId, filters, trx) {
    const conditions = (query) => {
      query.where('tenant_id', tenantId);
      if (filters.direction) query.andWhere('direction', filters.direction);
      if (filters.from) query.andWhere('paid_on', '>=', filters.from);
      if (filters.to) query.andWhere('paid_on', '<=', filters.to);
      return query;
    };
    const countQuery = conditions(trx('finance_payments')).count({ total: 'id' }).first();
    const itemsQuery = conditions(trx('finance_payments'))
      .select(
        'id',
        'direction',
        trx.raw('paid_on::text as ??', ['paidOn']),
        'currency',
        'amount',
        'description',
        'reference',
        'cash_account_id as cashAccountId',
        'counter_account_id as counterAccountId',
        'budget_id as budgetId',
        'journal_entry_id as journalEntryId',
        'status',
        'reversal_entry_id as reversalEntryId',
        'created_at as createdAt',
      )
      .orderBy('paid_on', 'desc')
      .orderBy('created_at', 'desc')
      .orderBy('id', 'desc')
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize);
    const [countRow, items] = await Promise.all([countQuery, itemsQuery]);
    return { items, totalItems: Number(countRow.total) };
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

Inject(KNEX)(FinanceRepository, undefined, 0);
Injectable()(FinanceRepository);

module.exports = { FinanceRepository };
