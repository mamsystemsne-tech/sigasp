'use strict';

const {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Query,
  Req,
} = require('@nestjs/common');
const {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} = require('@nestjs/swagger');
const { RequirePermissions } = require('../../common/auth-metadata');
const { httpErrorResponseSchema } = require('../../common/openapi.responses');
const { ZodValidationPipe } = require('../../common/zod-validation.pipe');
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
const {
  createAccountRequestSchema,
  listAccountsQuerySchema,
  createBudgetRequestSchema,
  listBudgetsQuerySchema,
  createJournalEntryRequestSchema,
  listJournalEntriesQuerySchema,
  createPaymentRequestSchema,
  listPaymentsQuerySchema,
  reversePaymentRequestSchema,
  accountResponseSchema,
  accountListItemResponseSchema,
  budgetResponseSchema,
  budgetListItemResponseSchema,
  journalEntryResponseSchema,
  journalEntryListItemResponseSchema,
  paymentResponseSchema,
  paymentListItemResponseSchema,
  paginatedResponseSchema,
} = require('./finance.openapi');
const { FinanceService } = require('./finance.service');

class FinanceController {
  constructor(financeService) {
    this.financeService = financeService;
  }

  createAccount(body, request) {
    return this.financeService.createAccount(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  listAccounts(query, request) {
    return this.financeService.listAccounts(request.user.tenantId, query);
  }

  createBudget(body, request) {
    return this.financeService.createBudget(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  listBudgets(query, request) {
    return this.financeService.listBudgets(request.user.tenantId, query);
  }

  createJournalEntry(body, request) {
    return this.financeService.createJournalEntry(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  listJournalEntries(query, request) {
    return this.financeService.listJournalEntries(request.user.tenantId, query);
  }

  getJournalEntry(entryId, request) {
    return this.financeService.getJournalEntry(request.user.tenantId, entryId);
  }

  createPayment(body, request) {
    return this.financeService.createPayment(
      request.user.tenantId,
      request.user.id,
      body,
    );
  }

  listPayments(query, request) {
    return this.financeService.listPayments(request.user.tenantId, query);
  }

  getPayment(paymentId, request) {
    return this.financeService.getPayment(request.user.tenantId, paymentId);
  }

  reversePayment(paymentId, body, request) {
    return this.financeService.reversePayment(
      request.user.tenantId,
      request.user.id,
      paymentId,
      body,
    );
  }
}

const ERROR_DESCRIPTIONS = {
  400: 'The request body, query parameters, or resource UUID is invalid.',
  401: 'A valid bearer access token is required.',
  403: 'The user does not have permission to perform this operation.',
  404: 'A referenced account, budget, journal, or payment does not exist in this tenant.',
  409: 'The command conflicts with an accounting or idempotency constraint.',
};

function financeErrorResponses(statuses) {
  return statuses.map((status) => ({
    status,
    description: ERROR_DESCRIPTIONS[status],
    schema: httpErrorResponseSchema,
  }));
}

function describeFinanceRoute(methodName, operation, details = {}) {
  const target = FinanceController.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(target, methodName);
  ApiOperation(operation)(target, methodName, descriptor);
  if (details.body) ApiBody(details.body)(target, methodName, descriptor);
  for (const parameter of details.parameters || []) {
    ApiParam(parameter)(target, methodName, descriptor);
  }
  for (const query of details.queries || []) {
    ApiQuery({
      name: query.name,
      required: false,
      description: query.description,
      schema: query.schema,
    })(target, methodName, descriptor);
  }
  for (const response of details.responses || []) {
    ApiResponse(response)(target, methodName, descriptor);
  }
}

Inject(FinanceService)(FinanceController, undefined, 0);
Controller('finance')(FinanceController);
ApiTags('Finance')(FinanceController);
ApiBearerAuth()(FinanceController);

Post('accounts')(FinanceController.prototype, 'createAccount', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'createAccount'));
Body(new ZodValidationPipe(createAccountSchema))(FinanceController.prototype, 'createAccount', 0);
Req()(FinanceController.prototype, 'createAccount', 1);
RequirePermissions('finance:accounts:create')(FinanceController.prototype, 'createAccount', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'createAccount'));
describeFinanceRoute('createAccount', {
  summary: 'Create a finance account',
  description: 'Creates an immutable tenant-scoped account; repeating the same code and definition returns the existing account.',
}, {
  body: { description: 'Account code, name, and accounting type.', schema: createAccountRequestSchema },
  responses: [
    { status: 201, description: 'The created or matching existing account.', schema: accountResponseSchema },
    ...financeErrorResponses([400, 401, 403, 409]),
  ],
});

Get('accounts')(FinanceController.prototype, 'listAccounts', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'listAccounts'));
Query(new ZodValidationPipe(listAccountsSchema))(FinanceController.prototype, 'listAccounts', 0);
Req()(FinanceController.prototype, 'listAccounts', 1);
RequirePermissions('finance:accounts:read')(FinanceController.prototype, 'listAccounts', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'listAccounts'));
describeFinanceRoute('listAccounts', {
  summary: 'List finance accounts',
  description: 'Returns a paginated, tenant-scoped chart of accounts.',
}, {
  queries: listAccountsQuerySchema,
  responses: [
    {
      status: 200,
      description: 'Accounts and pagination metadata.',
      schema: paginatedResponseSchema(accountListItemResponseSchema),
    },
    ...financeErrorResponses([400, 401, 403]),
  ],
});

Post('budgets')(FinanceController.prototype, 'createBudget', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'createBudget'));
Body(new ZodValidationPipe(createBudgetSchema))(FinanceController.prototype, 'createBudget', 0);
Req()(FinanceController.prototype, 'createBudget', 1);
RequirePermissions('finance:budgets:create')(FinanceController.prototype, 'createBudget', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'createBudget'));
describeFinanceRoute('createBudget', {
  summary: 'Create a finance budget',
  description: 'Creates an immutable positive budget for an expense account and non-overlapping period.',
}, {
  body: { description: 'Budget amount and accounting period.', schema: createBudgetRequestSchema },
  responses: [
    { status: 201, description: 'The created or matching existing budget.', schema: budgetResponseSchema },
    ...financeErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('budgets')(FinanceController.prototype, 'listBudgets', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'listBudgets'));
Query(new ZodValidationPipe(listBudgetsSchema))(FinanceController.prototype, 'listBudgets', 0);
Req()(FinanceController.prototype, 'listBudgets', 1);
RequirePermissions('finance:budgets:read')(FinanceController.prototype, 'listBudgets', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'listBudgets'));
describeFinanceRoute('listBudgets', {
  summary: 'List finance budgets',
  description: 'Returns budgets with actual and available amounts calculated from posted journal lines.',
}, {
  queries: listBudgetsQuerySchema,
  responses: [
    {
      status: 200,
      description: 'Budgets, utilization amounts, and pagination metadata.',
      schema: paginatedResponseSchema(budgetListItemResponseSchema),
    },
    ...financeErrorResponses([400, 401, 403]),
  ],
});

Post('journals')(FinanceController.prototype, 'createJournalEntry', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'createJournalEntry'));
Body(new ZodValidationPipe(createJournalEntrySchema))(FinanceController.prototype, 'createJournalEntry', 0);
Req()(FinanceController.prototype, 'createJournalEntry', 1);
RequirePermissions('finance:journals:create')(FinanceController.prototype, 'createJournalEntry', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'createJournalEntry'));
describeFinanceRoute('createJournalEntry', {
  summary: 'Create and post a journal entry',
  description: 'Posts an idempotent double-entry journal atomically after validating accounts, budgets, and matching positive debit/credit totals.',
}, {
  body: { description: 'Dated journal entry with balanced line items.', schema: createJournalEntryRequestSchema },
  responses: [
    { status: 201, description: 'The posted journal entry and its lines.', schema: journalEntryResponseSchema },
    ...financeErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('journals')(FinanceController.prototype, 'listJournalEntries', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'listJournalEntries'));
Query(new ZodValidationPipe(listJournalEntriesSchema))(FinanceController.prototype, 'listJournalEntries', 0);
Req()(FinanceController.prototype, 'listJournalEntries', 1);
RequirePermissions('finance:journals:read')(FinanceController.prototype, 'listJournalEntries', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'listJournalEntries'));
describeFinanceRoute('listJournalEntries', {
  summary: 'List finance journal entries',
  description: 'Returns posted entries and their lines, filtered by transaction date and currency.',
}, {
  queries: listJournalEntriesQuerySchema,
  responses: [
    {
      status: 200,
      description: 'Journal entries, lines, and pagination metadata.',
      schema: paginatedResponseSchema(journalEntryListItemResponseSchema),
    },
    ...financeErrorResponses([400, 401, 403]),
  ],
});

Get('journals/:id')(FinanceController.prototype, 'getJournalEntry', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'getJournalEntry'));
Param('id', new ZodValidationPipe(uuidSchema))(FinanceController.prototype, 'getJournalEntry', 0);
Req()(FinanceController.prototype, 'getJournalEntry', 1);
RequirePermissions('finance:journals:read')(FinanceController.prototype, 'getJournalEntry', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'getJournalEntry'));
describeFinanceRoute('getJournalEntry', {
  summary: 'Get a finance journal entry',
  description: 'Returns a tenant-scoped posted entry and its immutable lines.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Journal entry UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  responses: [
    { status: 200, description: 'The journal entry and its lines.', schema: journalEntryResponseSchema },
    ...financeErrorResponses([400, 401, 403, 404]),
  ],
});

Post('payments')(FinanceController.prototype, 'createPayment', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'createPayment'));
Body(new ZodValidationPipe(createPaymentSchema))(FinanceController.prototype, 'createPayment', 0);
Req()(FinanceController.prototype, 'createPayment', 1);
RequirePermissions('finance:payments:create')(FinanceController.prototype, 'createPayment', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'createPayment'));
describeFinanceRoute('createPayment', {
  summary: 'Create and post a payment',
  description: 'Creates a payment and its balanced journal entry in one transaction.',
}, {
  body: { description: 'Payment direction, accounts, amount, and idempotency key.', schema: createPaymentRequestSchema },
  responses: [
    { status: 201, description: 'The posted payment and linked journal entry.', schema: paymentResponseSchema },
    ...financeErrorResponses([400, 401, 403, 404, 409]),
  ],
});

Get('payments')(FinanceController.prototype, 'listPayments', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'listPayments'));
Query(new ZodValidationPipe(listPaymentsSchema))(FinanceController.prototype, 'listPayments', 0);
Req()(FinanceController.prototype, 'listPayments', 1);
RequirePermissions('finance:payments:read')(FinanceController.prototype, 'listPayments', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'listPayments'));
describeFinanceRoute('listPayments', {
  summary: 'List finance payments',
  description: 'Returns tenant-scoped payments, optionally filtered by direction and payment date.',
}, {
  queries: listPaymentsQuerySchema,
  responses: [
    {
      status: 200,
      description: 'Payments and pagination metadata.',
      schema: paginatedResponseSchema(paymentListItemResponseSchema),
    },
    ...financeErrorResponses([400, 401, 403]),
  ],
});

Get('payments/:id')(FinanceController.prototype, 'getPayment', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'getPayment'));
Param('id', new ZodValidationPipe(uuidSchema))(FinanceController.prototype, 'getPayment', 0);
Req()(FinanceController.prototype, 'getPayment', 1);
RequirePermissions('finance:payments:read')(FinanceController.prototype, 'getPayment', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'getPayment'));
describeFinanceRoute('getPayment', {
  summary: 'Get a finance payment',
  description: 'Returns payment details, its original journal entry, and any reversal journal entry.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Payment UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  responses: [
    { status: 200, description: 'The payment and its journal entries.', schema: paymentResponseSchema },
    ...financeErrorResponses([400, 401, 403, 404]),
  ],
});

Post('payments/:id/reverse')(FinanceController.prototype, 'reversePayment', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'reversePayment'));
Param('id', new ZodValidationPipe(uuidSchema))(FinanceController.prototype, 'reversePayment', 0);
Body(new ZodValidationPipe(reversePaymentSchema))(FinanceController.prototype, 'reversePayment', 1);
Req()(FinanceController.prototype, 'reversePayment', 2);
RequirePermissions('finance:payments:reverse')(FinanceController.prototype, 'reversePayment', Object.getOwnPropertyDescriptor(FinanceController.prototype, 'reversePayment'));
describeFinanceRoute('reversePayment', {
  summary: 'Reverse a finance payment',
  description: 'Adds an exactly reversed journal entry and marks the original payment reversed; the original is retained.',
}, {
  parameters: [{
    name: 'id',
    required: true,
    description: 'Payment UUID.',
    schema: { type: 'string', format: 'uuid' },
  }],
  body: { description: 'Reversal date, reason, and idempotency key.', schema: reversePaymentRequestSchema },
  responses: [
    { status: 201, description: 'The reversed payment and linked journal entries.', schema: paymentResponseSchema },
    ...financeErrorResponses([400, 401, 403, 404, 409]),
  ],
});

module.exports = { FinanceController };
