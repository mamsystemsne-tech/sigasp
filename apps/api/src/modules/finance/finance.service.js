'use strict';

const {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} = require('@nestjs/common');
const { isDeepStrictEqual } = require('node:util');
const { TransactionService } = require('../../database/transaction.service');
const { FinanceRepository } = require('./finance.repository');
const {
  createAccountSchema,
  createBudgetSchema,
  createJournalEntrySchema,
  createPaymentSchema,
  listAccountsSchema,
  listBudgetsSchema,
  listJournalEntriesSchema,
  listPaymentsSchema,
  reversePaymentSchema,
  uuidSchema,
} = require('./finance.schemas');

function formatMinorUnits(minorUnits) {
  const negative = minorUnits < 0n;
  const absolute = negative ? -minorUnits : minorUnits;
  const amount = `${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
  return negative ? `-${amount}` : amount;
}

class FinanceService {
  constructor(financeRepository, transactionService) {
    this.financeRepository = financeRepository;
    this.transactionService = transactionService;
  }

  async createAccount(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const account = createAccountSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const created = await this.financeRepository.createAccount({
        ...account,
        tenantId: tenant,
        createdBy,
      }, trx);
      if (created) {
        await this.financeRepository.recordAudit({
          tenantId: tenant,
          actorUserId: createdBy,
          action: 'finance.account.created',
          entityType: 'finance_account',
          entityId: created.id,
          metadata: { code: created.code, accountType: created.accountType },
        }, trx);
        return created;
      }

      const duplicate = await this.financeRepository.findAccountByCode(
        tenant,
        account.code,
        trx,
      );
      if (!duplicate) {
        throw new Error('Insertion de compte sans résultat après conflit d’unicité.');
      }
      const existing = await this.financeRepository.findAccount(tenant, duplicate.id, trx);
      if (existing.name !== account.name || existing.accountType !== account.accountType) {
        throw new ConflictException({
          code: 'FINANCE_ACCOUNT_CODE_REUSED',
          message: 'Le code de compte existe avec une autre définition.',
        });
      }
      return existing;
    });
  }

  async listAccounts(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listAccountsSchema.parse(query);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.financeRepository.listAccounts(tenant, filters, trx);
      return this.paginatedResult(result, filters);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async createBudget(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const budget = createBudgetSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const accounts = await this.financeRepository.lockAccounts(
        tenant,
        [budget.accountId],
        trx,
      );
      if (!accounts.length) {
        throw new NotFoundException({
          code: 'FINANCE_ACCOUNT_NOT_FOUND',
          message: 'Le compte budgétaire est introuvable.',
        });
      }
      if (accounts[0].account_type !== 'expense') {
        throw new ConflictException({
          code: 'FINANCE_BUDGET_ACCOUNT_INVALID',
          message: 'Un budget ne peut être rattaché qu’à un compte de charge.',
        });
      }

      const duplicate = await this.financeRepository.findBudgetByCode(
        tenant,
        budget.code,
        trx,
      );
      if (duplicate) {
        const existing = await this.financeRepository.getBudget(tenant, duplicate.id, trx);
        if (!this.budgetPayloadMatches(existing, budget)) {
          throw new ConflictException({
            code: 'FINANCE_BUDGET_CODE_REUSED',
            message: 'Le code budgétaire existe avec une autre définition.',
          });
        }
        return existing;
      }

      const overlapping = await this.financeRepository.findOverlappingBudget(
        tenant,
        budget.accountId,
        budget.periodStart,
        budget.periodEnd,
        trx,
      );
      if (overlapping) {
        throw new ConflictException({
          code: 'FINANCE_BUDGET_PERIOD_OVERLAP',
          message: 'La période chevauche un budget existant pour ce compte.',
        });
      }

      const created = await this.financeRepository.createBudget({
        ...budget,
        tenantId: tenant,
        createdBy,
      }, trx);
      if (!created) {
        const concurrentDuplicate = await this.financeRepository.findBudgetByCode(
          tenant,
          budget.code,
          trx,
        );
        if (!concurrentDuplicate) {
          throw new Error('Insertion de budget sans résultat après contrôle d’unicité.');
        }
        const existing = await this.financeRepository.getBudget(
          tenant,
          concurrentDuplicate.id,
          trx,
        );
        if (!this.budgetPayloadMatches(existing, budget)) {
          throw new ConflictException({
            code: 'FINANCE_BUDGET_CODE_REUSED',
            message: 'Le code budgétaire existe avec une autre définition.',
          });
        }
        return existing;
      }
      await this.financeRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'finance.budget.created',
        entityType: 'finance_budget',
        entityId: created.id,
        metadata: {
          accountId: created.accountId,
          amount: created.amount,
          periodStart: created.periodStart,
          periodEnd: created.periodEnd,
        },
      }, trx);
      return created;
    });
  }

  async listBudgets(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listBudgetsSchema.parse(query);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.financeRepository.listBudgets(tenant, filters, trx);
      return this.paginatedResult(result, filters);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async createJournalEntry(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const entry = createJournalEntrySchema.parse(payload);

    return this.transactionService.runForTenant(tenant, (trx) => (
      this.postJournalEntryInTransaction(tenant, createdBy, entry, trx)
    ));
  }

  async createPayment(tenantId, userId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const createdBy = userId == null ? null : uuidSchema.parse(userId);
    const payment = createPaymentSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const replayId = await this.financeRepository.findPaymentByIdempotencyKey(
        tenant,
        payment.idempotencyKey,
        trx,
      );
      if (replayId) {
        return this.resolvePaymentReplay(
          tenant,
          replayId.id,
          payment,
          createdBy,
          trx,
        );
      }

      const accountIds = [payment.cashAccountId, payment.counterAccountId].sort();
      const accounts = await this.financeRepository.lockAccounts(tenant, accountIds, trx);
      if (accounts.length !== accountIds.length) {
        throw new NotFoundException({
          code: 'FINANCE_ACCOUNT_NOT_FOUND',
          message: 'Un compte du paiement est introuvable.',
        });
      }
      const cashAccount = accounts.find((account) => account.id === payment.cashAccountId);
      const counterAccount = accounts.find((account) => account.id === payment.counterAccountId);
      const validCounterTypes = payment.direction === 'outgoing'
        ? ['expense', 'liability']
        : ['asset', 'revenue'];
      if (cashAccount.account_type !== 'asset'
        || !validCounterTypes.includes(counterAccount.account_type)) {
        throw new ConflictException({
          code: 'FINANCE_PAYMENT_ACCOUNT_TYPES_INVALID',
          message: 'Les types de comptes ne correspondent pas au sens du paiement.',
        });
      }

      if (payment.budgetId) {
        const budget = await this.financeRepository.lockBudget(tenant, payment.budgetId, trx);
        if (!budget) {
          throw new NotFoundException({
            code: 'FINANCE_BUDGET_NOT_FOUND',
            message: 'Le budget est introuvable.',
          });
        }
        if (budget.account_id !== payment.counterAccountId
          || counterAccount.account_type !== 'expense') {
          throw new ConflictException({
            code: 'FINANCE_BUDGET_ACCOUNT_MISMATCH',
            message: 'Le budget doit correspondre au compte de charge du paiement.',
          });
        }
      }

      const lines = payment.direction === 'outgoing'
        ? [
          {
            accountId: payment.counterAccountId,
            budgetId: payment.budgetId,
            debit: payment.amount,
            credit: '0.00',
            description: payment.description,
          },
          {
            accountId: payment.cashAccountId,
            debit: '0.00',
            credit: payment.amount,
            description: payment.description,
          },
        ]
        : [
          {
            accountId: payment.cashAccountId,
            debit: payment.amount,
            credit: '0.00',
            description: payment.description,
          },
          {
            accountId: payment.counterAccountId,
            debit: '0.00',
            credit: payment.amount,
            description: payment.description,
          },
        ];
      const journalEntry = await this.postJournalEntryInTransaction(
        tenant,
        createdBy,
        {
          transactionDate: payment.paidOn,
          currency: payment.currency,
          description: payment.description,
          idempotencyKey: `payment.${payment.idempotencyKey}`,
          lines,
        },
        trx,
      );
      const created = await this.financeRepository.createPayment({
        ...payment,
        tenantId: tenant,
        createdBy,
        journalEntryId: journalEntry.id,
      }, trx);
      if (!created) {
        const concurrentReplay = await this.financeRepository.findPaymentByIdempotencyKey(
          tenant,
          payment.idempotencyKey,
          trx,
        );
        if (!concurrentReplay) {
          throw new Error('Insertion de paiement sans résultat après conflit idempotent.');
        }
        return this.resolvePaymentReplay(
          tenant,
          concurrentReplay.id,
          payment,
          createdBy,
          trx,
        );
      }
      await this.financeRepository.recordAudit({
        tenantId: tenant,
        actorUserId: createdBy,
        action: 'finance.payment.posted',
        entityType: 'finance_payment',
        entityId: created.id,
        metadata: {
          direction: created.direction,
          amount: created.amount,
          currency: created.currency,
          journalEntryId: created.journalEntryId,
        },
      }, trx);
      return created;
    });
  }

  async reversePayment(tenantId, userId, paymentId, payload) {
    const tenant = uuidSchema.parse(tenantId);
    const actorUserId = userId == null ? null : uuidSchema.parse(userId);
    const id = uuidSchema.parse(paymentId);
    const reversal = reversePaymentSchema.parse(payload);

    return this.transactionService.runForTenant(tenant, async (trx) => {
      const payment = await this.financeRepository.findPayment(tenant, id, trx, { lock: true });
      if (!payment) {
        throw new NotFoundException({
          code: 'FINANCE_PAYMENT_NOT_FOUND',
          message: 'Le paiement est introuvable.',
        });
      }
      if (payment.status === 'reversed') {
        if (payment.reversalIdempotencyKey !== reversal.idempotencyKey
          || payment.reversalReason !== reversal.reason
          || payment.reversalDate !== reversal.reversalDate
          || payment.reversedBy !== actorUserId) {
          throw new ConflictException({
            code: 'FINANCE_PAYMENT_ALREADY_REVERSED',
            message: 'Le paiement a déjà été annulé par une autre opération.',
          });
        }
        return this.financeRepository.getPayment(tenant, id, trx);
      }

      const originalEntry = await this.financeRepository.getJournalEntry(
        tenant,
        payment.journalEntryId,
        trx,
      );
      const reversalEntry = await this.postJournalEntryInTransaction(
        tenant,
        actorUserId,
        {
          transactionDate: reversal.reversalDate,
          currency: payment.currency,
          description: `Annulation du paiement ${payment.id}: ${reversal.reason}`,
          idempotencyKey: `payment-reversal:${payment.id}:${reversal.idempotencyKey}`,
          lines: originalEntry.lines.map((line) => ({
            accountId: line.accountId,
            budgetId: line.budgetId || undefined,
            debit: line.credit,
            credit: line.debit,
            description: reversal.reason,
          })),
        },
        trx,
      );
      const reversed = await this.financeRepository.reversePayment({
        tenantId: tenant,
        paymentId: id,
        reversalEntryId: reversalEntry.id,
        reversalIdempotencyKey: reversal.idempotencyKey,
        reversalReason: reversal.reason,
        reversalDate: reversal.reversalDate,
        reversedBy: actorUserId,
      }, trx);
      if (!reversed) {
        throw new ConflictException({
          code: 'FINANCE_PAYMENT_ALREADY_REVERSED',
          message: 'Le paiement a déjà été annulé.',
        });
      }
      await this.financeRepository.recordAudit({
        tenantId: tenant,
        actorUserId,
        action: 'finance.payment.reversed',
        entityType: 'finance_payment',
        entityId: id,
        metadata: {
          reversalEntryId: reversalEntry.id,
          reason: reversal.reason,
          reversalDate: reversal.reversalDate,
        },
      }, trx);
      return reversed;
    });
  }

  async listPayments(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listPaymentsSchema.parse(query);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.financeRepository.listPayments(tenant, filters, trx);
      return this.paginatedResult(result, filters);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async getPayment(tenantId, paymentId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(paymentId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const payment = await this.financeRepository.getPayment(tenant, id, trx);
      if (!payment) {
        throw new NotFoundException({
          code: 'FINANCE_PAYMENT_NOT_FOUND',
          message: 'Le paiement est introuvable.',
        });
      }
      return payment;
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async postJournalEntryInTransaction(tenantId, actorUserId, entry, trx) {
    const replay = await this.financeRepository.findEntryByIdempotencyKey(
      tenantId,
      entry.idempotencyKey,
      trx,
    );
    if (replay) {
      return this.resolveJournalReplay(tenantId, replay, entry, actorUserId, trx);
    }

    const accountIds = [...new Set(entry.lines.map((line) => line.accountId))].sort();
    const accounts = await this.financeRepository.lockAccounts(tenantId, accountIds, trx);
    if (accounts.length !== accountIds.length) {
      throw new NotFoundException({
        code: 'FINANCE_ACCOUNT_NOT_FOUND',
        message: 'Un compte comptable est introuvable.',
      });
    }
    if (accounts.some((account) => !account.is_active)) {
      throw new ConflictException({
        code: 'FINANCE_ACCOUNT_INACTIVE',
        message: 'Une écriture ne peut utiliser un compte inactif.',
      });
    }

    const budgetIds = [...new Set(entry.lines.map((line) => line.budgetId).filter(Boolean))]
      .sort();
    for (const budgetId of budgetIds) {
      const budget = await this.financeRepository.lockBudget(tenantId, budgetId, trx);
      if (!budget) {
        throw new NotFoundException({
          code: 'FINANCE_BUDGET_NOT_FOUND',
          message: 'Un budget de la ligne est introuvable.',
        });
      }
      if (!entry.lines.some((line) => (
        line.budgetId === budgetId && line.accountId === budget.account_id
      ))) {
        throw new ConflictException({
          code: 'FINANCE_BUDGET_ACCOUNT_MISMATCH',
          message: 'Le budget doit correspondre au compte de charge de la ligne.',
        });
      }
    }

    const concurrentReplay = await this.financeRepository.findEntryByIdempotencyKey(
      tenantId,
      entry.idempotencyKey,
      trx,
    );
    if (concurrentReplay) {
      return this.resolveJournalReplay(tenantId, concurrentReplay, entry, actorUserId, trx);
    }

    const created = await this.financeRepository.createJournalEntry({
      ...entry,
      tenantId,
      createdBy: actorUserId,
    }, trx);
    if (!created) {
      const replayAfterConflict = await this.financeRepository.findEntryByIdempotencyKey(
        tenantId,
        entry.idempotencyKey,
        trx,
      );
      if (!replayAfterConflict) {
        throw new Error('Insertion de journal sans résultat après conflit idempotent.');
      }
      return this.resolveJournalReplay(
        tenantId,
        replayAfterConflict,
        entry,
        actorUserId,
        trx,
      );
    }

    const debitTotal = entry.lines.reduce(
      (sum, line) => sum + BigInt(line.debit.replace('.', '')),
      0n,
    );
    await this.financeRepository.recordAudit({
      tenantId,
      actorUserId,
      action: 'finance.journal.posted',
      entityType: 'finance_journal_entry',
      entityId: created.id,
      metadata: {
        currency: created.currency,
        lineCount: created.lines.length,
        debitTotal: formatMinorUnits(debitTotal),
      },
    }, trx);
    return created;
  }

  async resolvePaymentReplay(tenantId, paymentId, requested, createdBy, trx) {
    const existing = await this.financeRepository.getPayment(tenantId, paymentId, trx);
    const matches = existing.direction === requested.direction
      && existing.paidOn === requested.paidOn
      && existing.currency === requested.currency
      && existing.amount === requested.amount
      && existing.description === requested.description
      && existing.reference === (requested.reference || null)
      && existing.cashAccountId === requested.cashAccountId
      && existing.counterAccountId === requested.counterAccountId
      && existing.budgetId === (requested.budgetId || null)
      && existing.createdBy === createdBy;
    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à un autre paiement.',
      });
    }
    return existing;
  }

  budgetPayloadMatches(existing, requested) {
    return existing.name === requested.name
      && existing.accountId === requested.accountId
      && existing.periodStart === requested.periodStart
      && existing.periodEnd === requested.periodEnd
      && existing.amount === requested.amount;
  }

  async listJournalEntries(tenantId, query = {}) {
    const tenant = uuidSchema.parse(tenantId);
    const filters = listJournalEntriesSchema.parse(query);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const result = await this.financeRepository.listJournalEntries(tenant, filters, trx);
      return this.paginatedResult(result, filters);
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async getJournalEntry(tenantId, entryId) {
    const tenant = uuidSchema.parse(tenantId);
    const id = uuidSchema.parse(entryId);
    return this.transactionService.runForTenant(tenant, async (trx) => {
      const entry = await this.financeRepository.getJournalEntry(tenant, id, trx);
      if (!entry) {
        throw new NotFoundException({
          code: 'FINANCE_JOURNAL_NOT_FOUND',
          message: 'Écriture comptable introuvable.',
        });
      }
      return entry;
    }, { isolationLevel: 'repeatable read', readOnly: true });
  }

  async resolveJournalReplay(tenantId, existing, requested, createdBy, trx) {
    const existingEntry = existing.lines
      ? existing
      : await this.financeRepository.getJournalEntry(
        tenantId,
        existing.id,
        trx,
      );
    const existingLines = (existingEntry.lines || []).map((line) => ({
      accountId: line.accountId,
      budgetId: line.budgetId || null,
      debit: line.debit,
      credit: line.credit,
      description: line.description,
    }));
    const requestedLines = requested.lines.map((line) => ({
      accountId: line.accountId,
      budgetId: line.budgetId || null,
      debit: line.debit,
      credit: line.credit,
      description: line.description,
    }));
    const matches = existingEntry.transactionDate === requested.transactionDate
      && existingEntry.currency === requested.currency
      && existingEntry.description === requested.description
      && existingEntry.createdBy === createdBy
      && existingEntry.status === 'posted'
      && isDeepStrictEqual(existingLines, requestedLines);
    if (!matches) {
      throw new ConflictException({
        code: 'IDEMPOTENCY_KEY_REUSED',
        message: 'La clé d’idempotence est déjà associée à une autre écriture.',
      });
    }
    return existingEntry;
  }

  paginatedResult({ items, totalItems }, { page, pageSize }) {
    return {
      items,
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    };
  }
}

Inject(FinanceRepository)(FinanceService, undefined, 0);
Inject(TransactionService)(FinanceService, undefined, 1);
Injectable()(FinanceService);

module.exports = { FinanceService };
