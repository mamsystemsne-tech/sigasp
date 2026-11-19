require('reflect-metadata');
const knexFactory = require('knex');
const { randomUUID } = require('node:crypto');
const migrationConfig = require('../knexfile');
const { createKnexEnvironments, parseEnvironment } = require('../src/config/environment');
const { TransactionService } = require('../src/database/transaction.service');
const { FinanceRepository } = require('../src/modules/finance/finance.repository');
const { FinanceService } = require('../src/modules/finance/finance.service');
const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL Finance integration', () => {
  let migrationDb;
  let runtimeDb;
  let financeService;
  let tenantId;
  let otherTenantId;
  let userId;
  let cashAccountId;
  let receivableAccountId;
  let expenseAccountId;
  let concurrentExpenseAccountId;
  let budgetId;
  let paymentId;
  let paymentJournalEntryId;

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    const env = parseEnvironment(process.env);
    runtimeDb = knexFactory(createKnexEnvironments(env, 'runtime').test);
    await migrationDb.migrate.latest();
    financeService = new FinanceService(
      new FinanceRepository(runtimeDb),
      new TransactionService(runtimeDb),
    );

    const [tenant] = await migrationDb('tenants')
      .insert({ code: `FINANCE-${randomUUID()}`, name: 'Finance integration test' })
      .returning(['id']);
    tenantId = tenant.id;
    const [otherTenant] = await migrationDb('tenants')
      .insert({ code: `FINANCE-OTHER-${randomUUID()}`, name: 'Other finance tenant' })
      .returning(['id']);
    otherTenantId = otherTenant.id;

    [userId] = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const users = await trx('users')
        .insert({
          tenant_id: tenantId,
          email: `finance-${randomUUID()}@example.test`,
          password_hash: 'integration-only',
          display_name: 'Finance Manager',
        })
        .returning(['id']);
      return [users[0].id];
    });

    const cash = await financeService.createAccount(tenantId, userId, {
      code: 'CASH',
      name: 'Caisse principale',
      accountType: 'asset',
    });
    const expense = await financeService.createAccount(tenantId, userId, {
      code: 'OFFICE',
      name: 'Fournitures',
      accountType: 'expense',
    });
    const receivable = await financeService.createAccount(tenantId, userId, {
      code: 'RECEIVABLE',
      name: 'Créances clients',
      accountType: 'asset',
    });
    const concurrentExpense = await financeService.createAccount(tenantId, userId, {
      code: 'TRAVEL',
      name: 'Déplacements',
      accountType: 'expense',
    });
    cashAccountId = cash.id;
    receivableAccountId = receivable.id;
    expenseAccountId = expense.id;
    concurrentExpenseAccountId = concurrentExpense.id;
  });

  afterAll(async () => {
    if (runtimeDb) await runtimeDb.destroy();
    if (migrationDb) await migrationDb.destroy();
  });

  it('creates budgets and posts exact, balanced and auditable payments', async () => {
    const budgetPayload = {
      code: 'OFFICE-2026',
      name: 'Fournitures 2026',
      accountId: expenseAccountId,
      periodStart: '2026-01-01',
      periodEnd: '2026-12-31',
      amount: '100',
    };
    const budget = await financeService.createBudget(tenantId, userId, budgetPayload);
    budgetId = budget.id;
    expect(budget.amount).toBe('100.00');
    expect((await financeService.createBudget(tenantId, userId, budgetPayload)).id)
      .toBe(budget.id);
    await expect(financeService.createBudget(tenantId, userId, {
      ...budgetPayload,
      code: 'OFFICE-OVERLAP',
      periodStart: '2026-06-01',
    })).rejects.toMatchObject({
      response: { code: 'FINANCE_BUDGET_PERIOD_OVERLAP' },
    });

    const paymentPayload = {
      direction: 'outgoing',
      paidOn: '2026-11-14',
      currency: 'eur',
      amount: '80.1',
      description: 'Paiement fournitures',
      reference: 'FAC-2026-01',
      cashAccountId,
      counterAccountId: expenseAccountId,
      budgetId,
      idempotencyKey: randomUUID(),
    };
    const payment = await financeService.createPayment(tenantId, userId, paymentPayload);
    paymentId = payment.id;
    paymentJournalEntryId = payment.journalEntryId;
    expect(payment).toMatchObject({
      direction: 'outgoing',
      paidOn: paymentPayload.paidOn,
      amount: '80.10',
      status: 'posted',
      journalEntry: { status: 'posted', currency: 'EUR' },
    });
    expect(payment.journalEntry.lines.map((line) => [line.debit, line.credit])).toEqual([
      ['80.10', '0.00'],
      ['0.00', '80.10'],
    ]);
    expect((await financeService.createPayment(
      tenantId,
      userId,
      paymentPayload,
    )).id).toBe(payment.id);
    await expect(financeService.createPayment(tenantId, userId, {
      ...paymentPayload,
      amount: '80.11',
    })).rejects.toMatchObject({ response: { code: 'IDEMPOTENCY_KEY_REUSED' } });

    const [budgetSummary] = (await financeService.listBudgets(tenantId, {
      accountId: expenseAccountId,
    })).items;
    expect(budgetSummary).toMatchObject({
      actualAmount: '80.10',
      availableAmount: '19.90',
    });

    await expect(financeService.createPayment(tenantId, userId, {
      ...paymentPayload,
      amount: '20.00',
      idempotencyKey: randomUUID(),
    })).rejects.toThrow(/finance budget limit exceeded/);

    const reversal = await financeService.reversePayment(tenantId, userId, payment.id, {
      reversalDate: '2027-01-01',
      reason: 'Annulation fournisseur',
      idempotencyKey: 'reverse-office-01',
    });
    expect(reversal).toMatchObject({
      status: 'reversed',
      reversalEntry: { status: 'posted', transactionDate: '2027-01-01' },
    });
    expect((await financeService.reversePayment(tenantId, userId, payment.id, {
      reversalDate: '2027-01-01',
      reason: 'Annulation fournisseur',
      idempotencyKey: 'reverse-office-01',
    })).id).toBe(payment.id);
    await expect(financeService.reversePayment(tenantId, userId, payment.id, {
      reversalDate: '2027-01-01',
      reason: 'Autre motif',
      idempotencyKey: 'reverse-office-02',
    })).rejects.toMatchObject({
      response: { code: 'FINANCE_PAYMENT_ALREADY_REVERSED' },
    });

    const [reversedBudget] = (await financeService.listBudgets(tenantId, {
      accountId: expenseAccountId,
    })).items;
    expect(reversedBudget).toMatchObject({
      actualAmount: '0.00',
      availableAmount: '100.00',
    });
    const auditRows = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('audit_logs')
        .where({ tenant_id: tenantId, entity_id: payment.id })
        .whereIn('action', ['finance.payment.posted', 'finance.payment.reversed'])
        .count({ total: 'id' })
        .first();
    });
    expect(Number(auditRows.total)).toBe(2);
  });

  it('serializes competing budget postings and preserves tenant RLS', async () => {
    const concurrentBudget = await financeService.createBudget(tenantId, userId, {
      code: 'TRAVEL-2026',
      name: 'Déplacements 2026',
      accountId: concurrentExpenseAccountId,
      periodStart: '2026-01-01',
      periodEnd: '2026-12-31',
      amount: '100',
    });
    const makePayment = (key) => financeService.createPayment(tenantId, userId, {
      direction: 'outgoing',
      paidOn: '2026-11-14',
      currency: 'EUR',
      amount: '60.00',
      description: 'Paiement déplacements',
      cashAccountId,
      counterAccountId: concurrentExpenseAccountId,
      budgetId: concurrentBudget.id,
      idempotencyKey: key,
    });
    const results = await Promise.allSettled([
      makePayment(randomUUID()),
      makePayment(randomUUID()),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);

    const otherPayment = await financeService.createPayment(tenantId, userId, {
      direction: 'incoming',
      paidOn: '2026-11-15',
      currency: 'EUR',
      amount: '5.25',
      description: 'Encaissement client',
      cashAccountId,
      counterAccountId: receivableAccountId,
      idempotencyKey: randomUUID(),
    });
    expect(otherPayment.journalEntry.lines.map((line) => [line.debit, line.credit])).toEqual([
      ['5.25', '0.00'],
      ['0.00', '5.25'],
    ]);

    await expect(financeService.getPayment(otherTenantId, results
      .find((result) => result.status === 'fulfilled').value.id))
      .rejects.toMatchObject({ response: { code: 'FINANCE_PAYMENT_NOT_FOUND' } });
    expect(await runtimeDb('finance_accounts').select('id')).toEqual([]);
    expect(budgetId).toBeTruthy();
  });

  it('rejects a draft journal that tries to commit without posting', async () => {
    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      await trx('finance_journal_entries').insert({
        tenant_id: tenantId,
        transaction_date: '2026-11-14',
        currency: 'EUR',
        description: 'Draft forbidden at commit',
        idempotency_key: randomUUID(),
        created_by: userId,
      });
    })).rejects.toThrow(/must be posted before commit/);

    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      const [entry] = await trx('finance_journal_entries')
        .insert({
          tenant_id: tenantId,
          transaction_date: '2026-11-14',
          currency: 'EUR',
          description: 'Unbalanced journal',
          idempotency_key: randomUUID(),
          created_by: userId,
        })
        .returning(['id']);
      await trx('finance_journal_lines').insert([
        {
          tenant_id: tenantId,
          journal_entry_id: entry.id,
          account_id: cashAccountId,
          line_number: 1,
          debit: '10.00',
        },
        {
          tenant_id: tenantId,
          journal_entry_id: entry.id,
          account_id: expenseAccountId,
          line_number: 2,
          credit: '9.99',
        },
      ]);
      await trx('finance_journal_entries')
        .where({ tenant_id: tenantId, id: entry.id })
        .update({ status: 'posted', posted_at: trx.fn.now() });
    })).rejects.toThrow(/must balance before posting/);

    await expect(runtimeDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenantId]);
      return trx('finance_journal_lines')
        .where({ tenant_id: tenantId, journal_entry_id: paymentJournalEntryId })
        .update({ description: 'Mutation interdite' });
    })).rejects.toThrow(/immutable/);
  });
});
