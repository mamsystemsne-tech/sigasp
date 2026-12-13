'use strict';

const { z } = require('zod');

const uuidSchema = z.string().uuid();
const pageSchema = z.coerce.number().int().min(1).default(1);
const pageSizeSchema = z.coerce.number().int().min(1).max(100).default(25);
const currencySchema = z.string().trim().regex(/^[A-Za-z]{3}$/)
  .transform((value) => value.toUpperCase());
const moneySchema = z.string()
  .regex(/^\d{1,16}(\.\d{1,2})?$/, 'Le montant doit avoir au plus deux décimales.')
  .transform((value) => {
    const [integer, fraction = ''] = value.split('.');
    return `${integer}.${fraction.padEnd(2, '0')}`;
  });

const createAccountSchema = z.object({
  code: z.string().trim().min(1).max(40)
    .regex(/^[A-Za-z0-9._-]+$/)
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(1).max(180),
  accountType: z.enum(['asset', 'liability', 'equity', 'revenue', 'expense']),
});

const createBudgetSchema = z.object({
  code: z.string().trim().min(1).max(40)
    .regex(/^[A-Za-z0-9._-]+$/)
    .transform((value) => value.toUpperCase()),
  name: z.string().trim().min(1).max(180),
  accountId: uuidSchema,
  periodStart: z.string().date(),
  periodEnd: z.string().date(),
  amount: moneySchema,
}).superRefine((budget, context) => {
  if (budget.periodStart > budget.periodEnd) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['periodStart'],
      message: 'La période budgétaire est inversée.',
    });
  }
  if (BigInt(budget.amount.replace('.', '')) <= 0n) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['amount'],
      message: 'Le montant budgétaire doit être positif.',
    });
  }
});

const listAccountsSchema = z.object({
  page: pageSchema,
  pageSize: pageSizeSchema,
  accountType: z.enum(['asset', 'liability', 'equity', 'revenue', 'expense']).optional(),
  active: z.preprocess((value) => (typeof value === 'boolean' ? String(value) : value),
    z.enum(['true', 'false']).optional()).transform((value) => (
    value === undefined ? undefined : value === 'true'
  )),
});

const listBudgetsSchema = z.object({
  page: pageSchema,
  pageSize: pageSizeSchema,
  accountId: uuidSchema.optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
}).superRefine((query, context) => {
  if (query.from && query.to && query.from > query.to) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['from'],
      message: 'La date de début doit précéder ou égaler la date de fin.',
    });
  }
});

const journalLineSchema = z.object({
  accountId: uuidSchema,
  budgetId: uuidSchema.optional(),
  debit: z.string().default('0').pipe(moneySchema),
  credit: z.string().default('0').pipe(moneySchema),
  description: z.string().trim().max(500).default(''),
});

const createJournalEntrySchema = z.object({
  transactionDate: z.string().date(),
  currency: currencySchema,
  description: z.string().trim().min(1).max(2000),
  idempotencyKey: z.string().trim().min(1).max(128),
  lines: z.array(journalLineSchema).min(2).max(100),
}).superRefine((entry, context) => {
  let debitTotal = 0n;
  let creditTotal = 0n;
  entry.lines.forEach((line, index) => {
    const debit = BigInt(line.debit.replace('.', ''));
    const credit = BigInt(line.credit.replace('.', ''));
    if ((debit > 0n) === (credit > 0n)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lines', index],
        message: 'Chaque ligne doit porter un débit ou un crédit, pas les deux.',
      });
    }
    debitTotal += debit;
    creditTotal += credit;
  });
  if (debitTotal <= 0n || debitTotal !== creditTotal) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['lines'],
      message: 'Le total des débits doit être égal au total des crédits et positif.',
    });
  }
});

const createPaymentSchema = z.object({
  direction: z.enum(['incoming', 'outgoing']),
  paidOn: z.string().date(),
  currency: currencySchema,
  amount: moneySchema,
  description: z.string().trim().min(1).max(2000),
  reference: z.string().trim().max(120).optional(),
  cashAccountId: uuidSchema,
  counterAccountId: uuidSchema,
  budgetId: uuidSchema.optional(),
  idempotencyKey: z.string().trim().min(1).max(100),
}).superRefine((payment, context) => {
  if (BigInt(payment.amount.replace('.', '')) <= 0n) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['amount'],
      message: 'Le montant du paiement doit être positif.',
    });
  }
  if (payment.cashAccountId === payment.counterAccountId) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['counterAccountId'],
      message: 'Les comptes de trésorerie et de contrepartie doivent être différents.',
    });
  }
  if (payment.direction === 'incoming' && payment.budgetId) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['budgetId'],
      message: 'Un budget de dépense ne peut être rattaché à un encaissement.',
    });
  }
});

const reversePaymentSchema = z.object({
  reversalDate: z.string().date(),
  reason: z.string().trim().min(1).max(500),
  idempotencyKey: z.string().trim().min(1).max(64),
});

const listPaymentsSchema = z.object({
  page: pageSchema,
  pageSize: pageSizeSchema,
  direction: z.enum(['incoming', 'outgoing']).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
}).superRefine((query, context) => {
  if (query.from && query.to && query.from > query.to) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['from'],
      message: 'La date de début doit précéder ou égaler la date de fin.',
    });
  }
});

const listJournalEntriesSchema = z.object({
  page: pageSchema,
  pageSize: pageSizeSchema,
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  currency: currencySchema.optional(),
}).superRefine((query, context) => {
  if (query.from && query.to && query.from > query.to) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['from'],
      message: 'La date de début doit précéder ou égaler la date de fin.',
    });
  }
});

module.exports = {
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
};
