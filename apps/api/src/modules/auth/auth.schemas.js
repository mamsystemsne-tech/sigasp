const { z } = require('zod');

const uuidSchema = z.string().uuid();
const emailSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase());
const passwordSchema = z.string().min(12).max(1024);
const mfaCodeSchema = z.string().trim()
  .regex(/^(?:\d{6}|(?:[A-F0-9]{4}-){4}[A-F0-9]{4})$/i);

const loginSchema = z.object({
  tenantCode: z.string().trim().min(1).max(80),
  email: emailSchema,
  password: z.string().min(1).max(1024),
  mfaCode: mfaCodeSchema.optional(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1).max(256),
});

const logoutSchema = z.object({
  refreshToken: z.string().min(1).max(256),
});

const createUserSchema = z.object({
  email: emailSchema,
  displayName: z.string().trim().min(1).max(180),
  password: passwordSchema,
  role: z.enum([
    'ORG_ADMIN',
    'STOCK_MANAGER',
    'STOCK_VIEWER',
    'WORKFLOW_MANAGER',
    'PROCUREMENT_MANAGER',
    'FINANCE_MANAGER',
    'FINANCE_VIEWER',
  ]),
});

const usersListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  search: z.string().trim().max(120).optional(),
  isActive: z.union([z.enum(['true', 'false']), z.boolean()])
    .transform((value) => value === true || value === 'true').optional(),
});

const updateUserSchema = z.object({
  expectedVersion: z.number().int().min(1),
  displayName: z.string().trim().min(1).max(180).optional(),
  isActive: z.boolean().optional(),
}).strict().refine((value) => value.displayName !== undefined || value.isActive !== undefined, {
  message: 'Au moins un champ utilisateur doit être modifié',
});

const mfaEnrollmentSchema = z.object({
  password: passwordSchema,
});

const mfaVerificationSchema = z.object({
  code: mfaCodeSchema,
});

const mfaDisableSchema = z.object({
  password: passwordSchema,
  code: mfaCodeSchema,
});

const mfaRecoveryRequestSchema = z.object({
  currentPassword: passwordSchema,
  mfaCode: mfaCodeSchema,
  caseReference: z.string().trim()
    .regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,99}$/),
});

const mfaRecoveryApprovalSchema = mfaRecoveryRequestSchema;

const mfaRequiredRolesSchema = z.array(z.enum([
  'ORG_ADMIN',
  'STOCK_MANAGER',
  'STOCK_VIEWER',
  'WORKFLOW_MANAGER',
  'PROCUREMENT_MANAGER',
  'FINANCE_MANAGER',
  'FINANCE_VIEWER',
])).max(7).refine((roles) => new Set(roles).size === roles.length, {
  message: 'Chaque rôle MFA obligatoire ne peut être indiqué qu’une fois',
}).transform((roles) => [...roles].sort());

const mfaPolicySchema = z.object({
  requiredRoles: mfaRequiredRolesSchema,
});

const passwordRecoveryIssueSchema = z.object({
  email: emailSchema,
  currentPassword: passwordSchema,
});

const passwordRecoveryCompleteSchema = z.object({
  tenantCode: z.string().trim().min(1).max(80),
  email: emailSchema,
  recoveryToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  password: passwordSchema,
});

const apiKeyCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  permissions: z.array(z.string().regex(/^[a-z][a-z0-9:-]{1,99}$/))
    .min(1)
    .max(20)
    .refine((permissions) => new Set(permissions).size === permissions.length, {
      message: 'Chaque permission de clé API ne peut être indiquée qu’une fois',
    })
    .transform((permissions) => [...permissions].sort()),
  expiresInDays: z.number().int().min(1).max(90).default(30),
  currentPassword: passwordSchema,
  mfaCode: mfaCodeSchema,
});

const apiKeysListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

const apiKeyRevokeSchema = z.object({
  currentPassword: passwordSchema,
  mfaCode: mfaCodeSchema,
});

module.exports = {
  apiKeyCreateSchema,
  apiKeyRevokeSchema,
  apiKeysListSchema,
  createUserSchema,
  emailSchema,
  loginSchema,
  logoutSchema,
  mfaCodeSchema,
  mfaDisableSchema,
  mfaEnrollmentSchema,
  mfaPolicySchema,
  mfaRecoveryApprovalSchema,
  mfaRecoveryRequestSchema,
  mfaRequiredRolesSchema,
  mfaVerificationSchema,
  passwordRecoveryCompleteSchema,
  passwordRecoveryIssueSchema,
  passwordSchema,
  refreshSchema,
  uuidSchema,
  usersListSchema,
  updateUserSchema,
};
