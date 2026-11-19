require('reflect-metadata');
const {
  ConflictException,
} = require('@nestjs/common');
const { FinanceService } = require('../src/modules/finance/finance.service');
const { createJournalEntrySchema } = require('../src/modules/finance/finance.schemas');

const tenantId = 'c3d48f48-9846-4aeb-8e43-0d3578f63d8b';
const userId = 'e75cc4a5-ed0e-4abe-97b7-a2729e24233b';
const debitAccountId = '585bba88-4a9d-4c7e-84d0-295e17d26917';
const creditAccountId = 'aa0e926e-e878-47c6-961a-5ba136050003';
const entryId = '639e3898-0aab-461c-b9e3-1ad36c348489';
const payload = {
  transactionDate: '2026-11-14',
  currency: 'eur',
  description: 'Facture fournisseur',
  idempotencyKey: 'finance-entry-001',
  lines: [
    { accountId: debitAccountId, debit: '100.2' },
    { accountId: creditAccountId, credit: '100.20' },
  ],
};

function createService(overrides = {}) {
  const financeRepository = {
    createAccount: vi.fn(),
    findAccount: vi.fn(),
    findAccountByCode: vi.fn(),
    listAccounts: vi.fn(),
    lockAccounts: vi.fn(),
    findEntryByIdempotencyKey: vi.fn().mockResolvedValue(null),
    createJournalEntry: vi.fn(),
    getJournalEntry: vi.fn(),
    listJournalEntries: vi.fn(),
    recordAudit: vi.fn().mockResolvedValue(undefined),
    ...overrides.financeRepository,
  };
  const transactionService = {
    runForTenant: vi.fn(async (_tenantId, work) => work({})),
    ...overrides.transactionService,
  };
  return {
    service: new FinanceService(financeRepository, transactionService),
    financeRepository,
    transactionService,
  };
}

describe('FinanceService', () => {
  it('validates exact decimal balance without JavaScript floating-point arithmetic', () => {
    expect(createJournalEntrySchema.parse(payload)).toMatchObject({
      currency: 'EUR',
      lines: [
        { debit: '100.20', credit: '0.00' },
        { debit: '0.00', credit: '100.20' },
      ],
    });
    expect(() => createJournalEntrySchema.parse({
      ...payload,
      lines: [
        { accountId: debitAccountId, debit: '0.10' },
        { accountId: creditAccountId, credit: '0.11' },
      ],
    })).toThrow();
    expect(() => createJournalEntrySchema.parse({
      ...payload,
      lines: [
        { accountId: debitAccountId, debit: '0.01', credit: '0.01' },
        { accountId: creditAccountId, credit: '0.00' },
      ],
    })).toThrow();
  });

  it('posts the journal and audit in the same tenant transaction', async () => {
    const posted = {
      id: entryId,
      transactionDate: payload.transactionDate,
      currency: 'EUR',
      description: payload.description,
      idempotencyKey: payload.idempotencyKey,
      status: 'posted',
      createdBy: userId,
      lines: [
        { accountId: debitAccountId, debit: '100.20', credit: '0.00', description: '' },
        { accountId: creditAccountId, debit: '0.00', credit: '100.20', description: '' },
      ],
    };
    const { service, financeRepository, transactionService } = createService({
      financeRepository: {
        lockAccounts: vi.fn().mockResolvedValue([
          { id: debitAccountId, is_active: true },
          { id: creditAccountId, is_active: true },
        ]),
        createJournalEntry: vi.fn().mockResolvedValue(posted),
      },
    });

    await expect(service.createJournalEntry(tenantId, userId, payload)).resolves.toBe(posted);
    expect(transactionService.runForTenant).toHaveBeenCalledWith(
      tenantId,
      expect.any(Function),
    );
    expect(financeRepository.lockAccounts).toHaveBeenCalledWith(
      tenantId,
      [debitAccountId, creditAccountId].sort(),
      {},
    );
    expect(financeRepository.recordAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: 'finance.journal.posted',
      entityId: entryId,
      metadata: expect.objectContaining({ debitTotal: '100.20' }),
    }), {});
  });

  it('returns an exact idempotent replay and rejects a changed payload', async () => {
    const existing = {
      id: entryId,
      tenant_id: tenantId,
      transactionDate: payload.transactionDate,
      currency: 'EUR',
      description: payload.description,
      status: 'posted',
      createdBy: userId,
    };
    const complete = {
      ...existing,
      lines: [
        { accountId: debitAccountId, debit: '100.20', credit: '0.00', description: '' },
        { accountId: creditAccountId, debit: '0.00', credit: '100.20', description: '' },
      ],
    };
    const { service, financeRepository } = createService({
      financeRepository: {
        findEntryByIdempotencyKey: vi.fn().mockResolvedValue(existing),
        getJournalEntry: vi.fn().mockResolvedValue(complete),
      },
    });

    await expect(service.createJournalEntry(tenantId, userId, payload)).resolves.toBe(complete);
    await expect(service.createJournalEntry(tenantId, userId, {
      ...payload,
      description: 'Autre facture',
    })).rejects.toBeInstanceOf(ConflictException);
    expect(financeRepository.createJournalEntry).not.toHaveBeenCalled();
  });

  it('refuses missing or inactive accounts before creating a journal', async () => {
    const missingAccount = createService({
      financeRepository: {
        lockAccounts: vi.fn().mockResolvedValue([{ id: debitAccountId, is_active: true }]),
      },
    });
    await expect(missingAccount.service.createJournalEntry(tenantId, userId, payload))
      .rejects.toMatchObject({ response: { code: 'FINANCE_ACCOUNT_NOT_FOUND' } });

    const inactiveAccount = createService({
      financeRepository: {
        lockAccounts: vi.fn().mockResolvedValue([
          { id: debitAccountId, is_active: false },
          { id: creditAccountId, is_active: true },
        ]),
      },
    });
    await expect(inactiveAccount.service.createJournalEntry(tenantId, userId, payload))
      .rejects.toMatchObject({ response: { code: 'FINANCE_ACCOUNT_INACTIVE' } });
  });
});
