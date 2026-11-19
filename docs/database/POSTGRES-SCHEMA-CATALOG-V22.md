# PostgreSQL Physical Schema Catalog V22

Generated on 2026-11-18 by inspecting PostgreSQL 16.15 after `knex.migrate.latest()` on an empty disposable database. All 23 active migrations were applied; no historical migration was run. This catalog describes physical schema, not business approval.

Application tables: 48. Owner for every table: `sigasp_migrator`. See [V22 schema audit](./SCHEMA-AUDIT-V22.md).

## `api_keys`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `tenant_id` | `uuid` | no | PK |  |
| `id` | `uuid` | no | PK |  |
| `user_id` | `uuid` | no |  |  |
| `name` | `character varying(80)` | no |  |  |
| `key_hash` | `character varying(64)` | no |  |  |
| `permissions` | `text[]` | no |  |  |
| `expires_at` | `timestamp with time zone` | no |  |  |
| `last_used_at` | `timestamp with time zone` | yes |  |  |
| `revoked_at` | `timestamp with time zone` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `api_keys_expiry_valid`: `CHECK (expires_at > created_at)`
- CHECK `api_keys_hash_valid`: `CHECK (key_hash::text ~ '^[0-9a-f]{64}$'::text)`
- CHECK `api_keys_permissions_nonempty`: `CHECK (cardinality(permissions) > 0)`
- FOREIGN KEY `api_keys_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE`
- FOREIGN KEY `api_keys_tenant_id_user_id_foreign`: `FOREIGN KEY (tenant_id, user_id) REFERENCES users(tenant_id, id) ON DELETE CASCADE`
- PRIMARY KEY `api_keys_pkey`: `PRIMARY KEY (tenant_id, id)`
- UNIQUE `api_keys_key_hash_unique`: `UNIQUE (key_hash)`

Indexes:
- `api_keys_key_hash_unique`: `CREATE UNIQUE INDEX api_keys_key_hash_unique ON public.api_keys USING btree (key_hash)`
- `api_keys_pkey`: `CREATE UNIQUE INDEX api_keys_pkey ON public.api_keys USING btree (tenant_id, id)`
- `api_keys_tenant_created_idx`: `CREATE INDEX api_keys_tenant_created_idx ON public.api_keys USING btree (tenant_id, created_at)`
- `api_keys_tenant_validity_idx`: `CREATE INDEX api_keys_tenant_validity_idx ON public.api_keys USING btree (tenant_id, expires_at, revoked_at)`

## `audit_logs`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `bigint` | no | PK | `nextval('audit_logs_id_seq'::regclass)` |
| `tenant_id` | `uuid` | no |  |  |
| `actor_user_id` | `uuid` | yes |  |  |
| `action` | `character varying(120)` | no |  |  |
| `entity_type` | `character varying(120)` | no |  |  |
| `entity_id` | `character varying(120)` | yes |  |  |
| `metadata` | `jsonb` | no |  | `'{}'::jsonb` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `audit_logs_actor_user_id_foreign`: `FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL`
- FOREIGN KEY `audit_logs_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- PRIMARY KEY `audit_logs_pkey`: `PRIMARY KEY (id)`

Indexes:
- `audit_logs_pkey`: `CREATE UNIQUE INDEX audit_logs_pkey ON public.audit_logs USING btree (id)`
- `audit_logs_tenant_id_created_at_index`: `CREATE INDEX audit_logs_tenant_id_created_at_index ON public.audit_logs USING btree (tenant_id, created_at)`

## `auth_mfa`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `tenant_id` | `uuid` | no | PK |  |
| `user_id` | `uuid` | no | PK |  |
| `secret_ciphertext` | `text` | no |  |  |
| `secret_iv` | `character varying(16)` | no |  |  |
| `secret_tag` | `character varying(22)` | no |  |  |
| `enrollment_expires_at` | `timestamp with time zone` | yes |  |  |
| `enabled_at` | `timestamp with time zone` | yes |  |  |
| `last_used_step` | `bigint` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `auth_mfa_enrollment_state_check`: `CHECK (enabled_at IS NULL AND enrollment_expires_at IS NOT NULL OR enabled_at IS NOT NULL AND enrollment_expires_at IS NULL)`
- FOREIGN KEY `auth_mfa_tenant_id_user_id_foreign`: `FOREIGN KEY (tenant_id, user_id) REFERENCES users(tenant_id, id) ON DELETE CASCADE`
- PRIMARY KEY `auth_mfa_pkey`: `PRIMARY KEY (tenant_id, user_id)`

Indexes:
- `auth_mfa_pkey`: `CREATE UNIQUE INDEX auth_mfa_pkey ON public.auth_mfa USING btree (tenant_id, user_id)`

## `auth_mfa_policies`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `tenant_id` | `uuid` | no | PK |  |
| `required_roles` | `text[]` | no |  | `'{}'::text[]` |
| `updated_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `auth_mfa_policies_supported_roles_check`: `CHECK (required_roles <@ ARRAY['ORG_ADMIN'::text, 'STOCK_MANAGER'::text, 'STOCK_VIEWER'::text, 'WORKFLOW_MANAGER'::text, 'PROCUREMENT_MANAGER'::text, 'FINANCE_MANAGER'::text, 'FINANCE_VIEWER'::text])`
- FOREIGN KEY `auth_mfa_policies_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE`
- PRIMARY KEY `auth_mfa_policies_pkey`: `PRIMARY KEY (tenant_id)`

Indexes:
- `auth_mfa_policies_pkey`: `CREATE UNIQUE INDEX auth_mfa_policies_pkey ON public.auth_mfa_policies USING btree (tenant_id)`

## `auth_mfa_recovery_codes`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `tenant_id` | `uuid` | no | PK |  |
| `user_id` | `uuid` | no | PK |  |
| `code_hash` | `character varying(64)` | no | PK |  |
| `used_at` | `timestamp with time zone` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `auth_mfa_recovery_codes_tenant_id_user_id_foreign`: `FOREIGN KEY (tenant_id, user_id) REFERENCES auth_mfa(tenant_id, user_id) ON DELETE CASCADE`
- PRIMARY KEY `auth_mfa_recovery_codes_pkey`: `PRIMARY KEY (tenant_id, user_id, code_hash)`

Indexes:
- `auth_mfa_recovery_codes_pkey`: `CREATE UNIQUE INDEX auth_mfa_recovery_codes_pkey ON public.auth_mfa_recovery_codes USING btree (tenant_id, user_id, code_hash)`

## `auth_mfa_recovery_requests`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `tenant_id` | `uuid` | no | PK |  |
| `id` | `uuid` | no | PK |  |
| `target_user_id` | `uuid` | no |  |  |
| `requested_by_user_id` | `uuid` | no |  |  |
| `approved_by_user_id` | `uuid` | yes |  |  |
| `case_reference` | `character varying(100)` | no |  |  |
| `status` | `character varying(16)` | no |  | `'pending'::character varying` |
| `expires_at` | `timestamp with time zone` | no |  |  |
| `approved_at` | `timestamp with time zone` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `auth_mfa_recovery_request_approval_state_valid`: `CHECK (status::text = 'approved'::text AND approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL OR status::text <> 'approved'::text AND approved_by_user_id IS NULL AND approved_at IS NULL)`
- CHECK `auth_mfa_recovery_request_distinct_approver`: `CHECK (approved_by_user_id IS NULL OR approved_by_user_id <> requested_by_user_id)`
- CHECK `auth_mfa_recovery_request_expiry_valid`: `CHECK (expires_at > created_at)`
- CHECK `auth_mfa_recovery_request_status_valid`: `CHECK (status::text = ANY (ARRAY['pending'::character varying, 'approved'::character varying, 'expired'::character varying, 'cancelled'::character varying]::text[]))`
- FOREIGN KEY `auth_mfa_recovery_requests_tenant_id_approved_by_user_id_foreig`: `FOREIGN KEY (tenant_id, approved_by_user_id) REFERENCES users(tenant_id, id) ON DELETE CASCADE`
- FOREIGN KEY `auth_mfa_recovery_requests_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE`
- FOREIGN KEY `auth_mfa_recovery_requests_tenant_id_requested_by_user_id_forei`: `FOREIGN KEY (tenant_id, requested_by_user_id) REFERENCES users(tenant_id, id) ON DELETE CASCADE`
- FOREIGN KEY `auth_mfa_recovery_requests_tenant_id_target_user_id_foreign`: `FOREIGN KEY (tenant_id, target_user_id) REFERENCES users(tenant_id, id) ON DELETE CASCADE`
- PRIMARY KEY `auth_mfa_recovery_requests_pkey`: `PRIMARY KEY (tenant_id, id)`

Indexes:
- `auth_mfa_recovery_pending_idx`: `CREATE INDEX auth_mfa_recovery_pending_idx ON public.auth_mfa_recovery_requests USING btree (tenant_id, status, expires_at)`
- `auth_mfa_recovery_requests_pkey`: `CREATE UNIQUE INDEX auth_mfa_recovery_requests_pkey ON public.auth_mfa_recovery_requests USING btree (tenant_id, id)`
- `auth_mfa_recovery_target_status_idx`: `CREATE INDEX auth_mfa_recovery_target_status_idx ON public.auth_mfa_recovery_requests USING btree (tenant_id, target_user_id, status, expires_at)`

## `auth_password_recovery_tokens`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `tenant_id` | `uuid` | no | PK |  |
| `user_id` | `uuid` | no | PK |  |
| `token_hash` | `character varying(64)` | no | PK |  |
| `expires_at` | `timestamp with time zone` | no |  |  |
| `used_at` | `timestamp with time zone` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `auth_password_recovery_expiry_valid`: `CHECK (expires_at > created_at)`
- CHECK `auth_password_recovery_token_hash_valid`: `CHECK (token_hash::text ~ '^[0-9a-f]{64}$'::text)`
- FOREIGN KEY `auth_password_recovery_tokens_tenant_id_user_id_foreign`: `FOREIGN KEY (tenant_id, user_id) REFERENCES users(tenant_id, id) ON DELETE CASCADE`
- PRIMARY KEY `auth_password_recovery_tokens_pkey`: `PRIMARY KEY (tenant_id, user_id, token_hash)`

Indexes:
- `auth_password_recovery_tokens_pkey`: `CREATE UNIQUE INDEX auth_password_recovery_tokens_pkey ON public.auth_password_recovery_tokens USING btree (tenant_id, user_id, token_hash)`

## `auth_sessions`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK |  |
| `tenant_id` | `uuid` | no |  |  |
| `user_id` | `uuid` | no |  |  |
| `expires_at` | `timestamp with time zone` | no |  |  |
| `revoked_at` | `timestamp with time zone` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `auth_sessions_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `auth_sessions_tenant_id_user_id_foreign`: `FOREIGN KEY (tenant_id, user_id) REFERENCES users(tenant_id, id) ON DELETE CASCADE`
- PRIMARY KEY `auth_sessions_pkey`: `PRIMARY KEY (id)`
- UNIQUE `auth_sessions_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `auth_sessions_pkey`: `CREATE UNIQUE INDEX auth_sessions_pkey ON public.auth_sessions USING btree (id)`
- `auth_sessions_tenant_id_id_unique`: `CREATE UNIQUE INDEX auth_sessions_tenant_id_id_unique ON public.auth_sessions USING btree (tenant_id, id)`
- `auth_sessions_tenant_user_expiry_idx`: `CREATE INDEX auth_sessions_tenant_user_expiry_idx ON public.auth_sessions USING btree (tenant_id, user_id, expires_at)`

## `finance_accounts`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `code` | `character varying(40)` | no |  |  |
| `name` | `character varying(180)` | no |  |  |
| `account_type` | `character varying(16)` | no |  |  |
| `is_active` | `boolean` | no |  | `true` |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `finance_accounts_text_nonempty`: `CHECK (btrim(code::text) <> ''::text AND btrim(name::text) <> ''::text)`
- CHECK `finance_accounts_type_valid`: `CHECK (account_type::text = ANY (ARRAY['asset'::character varying, 'liability'::character varying, 'equity'::character varying, 'revenue'::character varying, 'expense'::character varying]::text[]))`
- FOREIGN KEY `finance_accounts_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_accounts_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- PRIMARY KEY `finance_accounts_pkey`: `PRIMARY KEY (id)`
- UNIQUE `finance_accounts_tenant_code_unique`: `UNIQUE (tenant_id, code)`
- UNIQUE `finance_accounts_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `finance_accounts_pkey`: `CREATE UNIQUE INDEX finance_accounts_pkey ON public.finance_accounts USING btree (id)`
- `finance_accounts_tenant_code_unique`: `CREATE UNIQUE INDEX finance_accounts_tenant_code_unique ON public.finance_accounts USING btree (tenant_id, code)`
- `finance_accounts_tenant_id_id_unique`: `CREATE UNIQUE INDEX finance_accounts_tenant_id_id_unique ON public.finance_accounts USING btree (tenant_id, id)`
- `finance_accounts_type_active_idx`: `CREATE INDEX finance_accounts_type_active_idx ON public.finance_accounts USING btree (tenant_id, account_type, is_active)`

## `finance_budgets`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `code` | `character varying(40)` | no |  |  |
| `name` | `character varying(180)` | no |  |  |
| `account_id` | `uuid` | no |  |  |
| `period_start` | `date` | no |  |  |
| `period_end` | `date` | no |  |  |
| `amount` | `numeric(18,2)` | no |  |  |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `finance_budgets_amount_positive`: `CHECK (amount > 0::numeric)`
- CHECK `finance_budgets_period_valid`: `CHECK (period_end >= period_start)`
- CHECK `finance_budgets_text_nonempty`: `CHECK (btrim(code::text) <> ''::text AND btrim(name::text) <> ''::text)`
- FOREIGN KEY `finance_budgets_tenant_id_account_id_foreign`: `FOREIGN KEY (tenant_id, account_id) REFERENCES finance_accounts(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_budgets_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_budgets_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- PRIMARY KEY `finance_budgets_pkey`: `PRIMARY KEY (id)`
- UNIQUE `finance_budgets_tenant_code_unique`: `UNIQUE (tenant_id, code)`
- UNIQUE `finance_budgets_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `finance_budgets_account_period_idx`: `CREATE INDEX finance_budgets_account_period_idx ON public.finance_budgets USING btree (tenant_id, account_id, period_start, period_end)`
- `finance_budgets_pkey`: `CREATE UNIQUE INDEX finance_budgets_pkey ON public.finance_budgets USING btree (id)`
- `finance_budgets_tenant_code_unique`: `CREATE UNIQUE INDEX finance_budgets_tenant_code_unique ON public.finance_budgets USING btree (tenant_id, code)`
- `finance_budgets_tenant_id_id_unique`: `CREATE UNIQUE INDEX finance_budgets_tenant_id_id_unique ON public.finance_budgets USING btree (tenant_id, id)`

## `finance_journal_entries`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `transaction_date` | `date` | no |  |  |
| `currency` | `character varying(3)` | no |  |  |
| `description` | `text` | no |  |  |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `status` | `character varying(12)` | no |  | `'draft'::character varying` |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `posted_at` | `timestamp with time zone` | yes |  |  |

Constraints:
- CHECK `finance_journal_currency_valid`: `CHECK (currency::text ~ '^[A-Z]{3}$'::text)`
- CHECK `finance_journal_status_valid`: `CHECK (status::text = ANY (ARRAY['draft'::character varying, 'posted'::character varying]::text[]))`
- CHECK `finance_journal_text_nonempty`: `CHECK (btrim(description) <> ''::text AND btrim(idempotency_key::text) <> ''::text)`
- FOREIGN KEY `finance_journal_entries_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_journal_entries_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- PRIMARY KEY `finance_journal_entries_pkey`: `PRIMARY KEY (id)`
- TRIGGER CONSTRAINT `finance_journal_entries_posted_on_commit`: `TRIGGER DEFERRABLE INITIALLY DEFERRED`
- UNIQUE `finance_journal_entries_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `finance_journal_entries_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`

Indexes:
- `finance_journal_entries_pkey`: `CREATE UNIQUE INDEX finance_journal_entries_pkey ON public.finance_journal_entries USING btree (id)`
- `finance_journal_entries_tenant_date_idx`: `CREATE INDEX finance_journal_entries_tenant_date_idx ON public.finance_journal_entries USING btree (tenant_id, transaction_date, created_at)`
- `finance_journal_entries_tenant_id_id_unique`: `CREATE UNIQUE INDEX finance_journal_entries_tenant_id_id_unique ON public.finance_journal_entries USING btree (tenant_id, id)`
- `finance_journal_entries_tenant_idempotency_unique`: `CREATE UNIQUE INDEX finance_journal_entries_tenant_idempotency_unique ON public.finance_journal_entries USING btree (tenant_id, idempotency_key)`

## `finance_journal_lines`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `journal_entry_id` | `uuid` | no |  |  |
| `account_id` | `uuid` | no |  |  |
| `budget_id` | `uuid` | yes |  |  |
| `line_number` | `integer` | no |  |  |
| `debit` | `numeric(18,2)` | no |  | `'0'::numeric` |
| `credit` | `numeric(18,2)` | no |  | `'0'::numeric` |
| `description` | `text` | no |  | `''::text` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `finance_journal_line_number_positive`: `CHECK (line_number > 0)`
- CHECK `finance_journal_line_one_side_positive`: `CHECK (debit > 0::numeric AND credit = 0::numeric OR credit > 0::numeric AND debit = 0::numeric)`
- FOREIGN KEY `finance_journal_lines_tenant_id_account_id_foreign`: `FOREIGN KEY (tenant_id, account_id) REFERENCES finance_accounts(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_journal_lines_tenant_id_budget_id_foreign`: `FOREIGN KEY (tenant_id, budget_id) REFERENCES finance_budgets(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_journal_lines_tenant_id_journal_entry_id_foreign`: `FOREIGN KEY (tenant_id, journal_entry_id) REFERENCES finance_journal_entries(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `finance_journal_lines_pkey`: `PRIMARY KEY (id)`
- UNIQUE `finance_journal_lines_entry_line_unique`: `UNIQUE (tenant_id, journal_entry_id, line_number)`
- UNIQUE `finance_journal_lines_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `finance_journal_lines_account_entry_idx`: `CREATE INDEX finance_journal_lines_account_entry_idx ON public.finance_journal_lines USING btree (tenant_id, account_id, journal_entry_id)`
- `finance_journal_lines_entry_line_unique`: `CREATE UNIQUE INDEX finance_journal_lines_entry_line_unique ON public.finance_journal_lines USING btree (tenant_id, journal_entry_id, line_number)`
- `finance_journal_lines_pkey`: `CREATE UNIQUE INDEX finance_journal_lines_pkey ON public.finance_journal_lines USING btree (id)`
- `finance_journal_lines_tenant_id_id_unique`: `CREATE UNIQUE INDEX finance_journal_lines_tenant_id_id_unique ON public.finance_journal_lines USING btree (tenant_id, id)`

## `finance_payments`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `direction` | `character varying(8)` | no |  |  |
| `paid_on` | `date` | no |  |  |
| `currency` | `character varying(3)` | no |  |  |
| `amount` | `numeric(18,2)` | no |  |  |
| `description` | `text` | no |  |  |
| `reference` | `character varying(120)` | yes |  |  |
| `cash_account_id` | `uuid` | no |  |  |
| `counter_account_id` | `uuid` | no |  |  |
| `budget_id` | `uuid` | yes |  |  |
| `journal_entry_id` | `uuid` | no |  |  |
| `idempotency_key` | `character varying(100)` | no |  |  |
| `status` | `character varying(10)` | no |  | `'posted'::character varying` |
| `reversal_entry_id` | `uuid` | yes |  |  |
| `reversal_idempotency_key` | `character varying(64)` | yes |  |  |
| `reversal_reason` | `text` | yes |  |  |
| `reversal_date` | `date` | yes |  |  |
| `reversed_by` | `uuid` | yes |  |  |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `finance_payments_accounts_distinct`: `CHECK (cash_account_id <> counter_account_id)`
- CHECK `finance_payments_amount_positive`: `CHECK (amount > 0::numeric)`
- CHECK `finance_payments_currency_valid`: `CHECK (currency::text ~ '^[A-Z]{3}$'::text)`
- CHECK `finance_payments_direction_valid`: `CHECK (direction::text = ANY (ARRAY['incoming'::character varying, 'outgoing'::character varying]::text[]))`
- CHECK `finance_payments_incoming_without_budget`: `CHECK (direction::text <> 'incoming'::text OR budget_id IS NULL)`
- CHECK `finance_payments_reference_nonempty`: `CHECK (reference IS NULL OR btrim(reference::text) <> ''::text)`
- CHECK `finance_payments_reversal_state_valid`: `CHECK (status::text = 'posted'::text AND reversal_entry_id IS NULL AND reversal_idempotency_key IS NULL AND reversal_reason IS NULL AND reversal_date IS NULL AND reversed_by IS NULL OR status::text = 'reversed'::text AND reversal_entry_id IS NOT NULL AND reversal_idempotency_key IS NOT NULL AND btrim(reversal_reason) <> ''::text AND reversal_date IS NOT NULL AND reversed_by IS NOT NULL)`
- CHECK `finance_payments_text_nonempty`: `CHECK (btrim(description) <> ''::text AND btrim(idempotency_key::text) <> ''::text)`
- FOREIGN KEY `finance_payments_tenant_id_budget_id_foreign`: `FOREIGN KEY (tenant_id, budget_id) REFERENCES finance_budgets(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_payments_tenant_id_cash_account_id_foreign`: `FOREIGN KEY (tenant_id, cash_account_id) REFERENCES finance_accounts(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_payments_tenant_id_counter_account_id_foreign`: `FOREIGN KEY (tenant_id, counter_account_id) REFERENCES finance_accounts(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_payments_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_payments_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_payments_tenant_id_journal_entry_id_foreign`: `FOREIGN KEY (tenant_id, journal_entry_id) REFERENCES finance_journal_entries(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_payments_tenant_id_reversal_entry_id_foreign`: `FOREIGN KEY (tenant_id, reversal_entry_id) REFERENCES finance_journal_entries(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `finance_payments_tenant_id_reversed_by_foreign`: `FOREIGN KEY (tenant_id, reversed_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `finance_payments_pkey`: `PRIMARY KEY (id)`
- UNIQUE `finance_payments_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `finance_payments_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`
- UNIQUE `finance_payments_tenant_journal_unique`: `UNIQUE (tenant_id, journal_entry_id)`
- UNIQUE `finance_payments_tenant_reversal_idempotency_unique`: `UNIQUE (tenant_id, reversal_idempotency_key)`

Indexes:
- `finance_payments_pkey`: `CREATE UNIQUE INDEX finance_payments_pkey ON public.finance_payments USING btree (id)`
- `finance_payments_tenant_date_idx`: `CREATE INDEX finance_payments_tenant_date_idx ON public.finance_payments USING btree (tenant_id, paid_on, created_at)`
- `finance_payments_tenant_id_id_unique`: `CREATE UNIQUE INDEX finance_payments_tenant_id_id_unique ON public.finance_payments USING btree (tenant_id, id)`
- `finance_payments_tenant_idempotency_unique`: `CREATE UNIQUE INDEX finance_payments_tenant_idempotency_unique ON public.finance_payments USING btree (tenant_id, idempotency_key)`
- `finance_payments_tenant_journal_unique`: `CREATE UNIQUE INDEX finance_payments_tenant_journal_unique ON public.finance_payments USING btree (tenant_id, journal_entry_id)`
- `finance_payments_tenant_reversal_idempotency_unique`: `CREATE UNIQUE INDEX finance_payments_tenant_reversal_idempotency_unique ON public.finance_payments USING btree (tenant_id, reversal_idempotency_key)`

## `http_rate_limit_counters`

Owner: `sigasp_migrator` | Tenant scoped: no | RLS: not enabled | Policies: 0

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `throttler_name` | `character varying(80)` | no | PK |  |
| `tracker_hash` | `character varying(64)` | no | PK |  |
| `total_hits` | `bigint` | no |  |  |
| `hit_timestamps` | `timestamp with time zone[]` | no |  | `ARRAY[]::timestamp with time zone[]` |
| `window_expires_at` | `timestamp with time zone` | no |  |  |
| `blocked_until` | `timestamp with time zone` | yes |  |  |
| `updated_at` | `timestamp with time zone` | no |  |  |

Constraints:
- PRIMARY KEY `http_rate_limit_counters_pkey`: `PRIMARY KEY (throttler_name, tracker_hash)`

Indexes:
- `http_rate_limit_counters_pkey`: `CREATE UNIQUE INDEX http_rate_limit_counters_pkey ON public.http_rate_limit_counters USING btree (throttler_name, tracker_hash)`
- `http_rate_limit_counters_window_expires_at_blocked_until_index`: `CREATE INDEX http_rate_limit_counters_window_expires_at_blocked_until_index ON public.http_rate_limit_counters USING btree (window_expires_at, blocked_until)`

## `offline_devices`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK |  |
| `tenant_id` | `uuid` | no |  |  |
| `user_id` | `uuid` | no |  |  |
| `name` | `character varying(120)` | no |  |  |
| `platform` | `character varying(60)` | no |  |  |
| `client_version` | `character varying(50)` | no |  |  |
| `last_client_sequence` | `bigint` | no |  | `'0'::bigint` |
| `last_reserved_sequence` | `bigint` | no |  | `'0'::bigint` |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `last_seen_at` | `timestamp with time zone` | yes |  |  |
| `revoked_at` | `timestamp with time zone` | yes |  |  |

Constraints:
- CHECK `offline_devices_reserved_sequence_valid`: `CHECK (last_reserved_sequence >= last_client_sequence)`
- CHECK `offline_devices_sequence_nonnegative`: `CHECK (last_client_sequence >= 0)`
- CHECK `offline_devices_text_nonempty`: `CHECK (btrim(name::text) <> ''::text AND btrim(platform::text) <> ''::text AND btrim(client_version::text) <> ''::text)`
- FOREIGN KEY `offline_devices_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `offline_devices_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `offline_devices_tenant_id_user_id_foreign`: `FOREIGN KEY (tenant_id, user_id) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `offline_devices_pkey`: `PRIMARY KEY (id)`
- UNIQUE `offline_devices_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `offline_devices_tenant_user_id_unique`: `UNIQUE (tenant_id, user_id, id)`

Indexes:
- `offline_devices_pkey`: `CREATE UNIQUE INDEX offline_devices_pkey ON public.offline_devices USING btree (id)`
- `offline_devices_tenant_id_id_unique`: `CREATE UNIQUE INDEX offline_devices_tenant_id_id_unique ON public.offline_devices USING btree (tenant_id, id)`
- `offline_devices_tenant_user_id_unique`: `CREATE UNIQUE INDEX offline_devices_tenant_user_id_unique ON public.offline_devices USING btree (tenant_id, user_id, id)`
- `offline_devices_user_active_idx`: `CREATE INDEX offline_devices_user_active_idx ON public.offline_devices USING btree (tenant_id, user_id, revoked_at)`

## `offline_sync_batches`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK |  |
| `tenant_id` | `uuid` | no |  |  |
| `device_id` | `uuid` | no |  |  |
| `actor_user_id` | `uuid` | no |  |  |
| `client_version` | `character varying(50)` | no |  |  |
| `payload_hash` | `character varying(64)` | no |  |  |
| `operation_count` | `integer` | no |  |  |
| `status` | `character varying(16)` | no |  | `'processing'::character varying` |
| `response` | `jsonb` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `completed_at` | `timestamp with time zone` | yes |  |  |

Constraints:
- CHECK `offline_sync_batches_completion_valid`: `CHECK ((status::text = 'completed'::text) = (response IS NOT NULL AND completed_at IS NOT NULL))`
- CHECK `offline_sync_batches_count_valid`: `CHECK (operation_count >= 1 AND operation_count <= 100)`
- CHECK `offline_sync_batches_hash_valid`: `CHECK (payload_hash::text ~ '^[0-9a-f]{64}$'::text)`
- CHECK `offline_sync_batches_status_valid`: `CHECK (status::text = ANY (ARRAY['processing'::character varying, 'completed'::character varying]::text[]))`
- FOREIGN KEY `offline_sync_batches_tenant_id_actor_user_id_foreign`: `FOREIGN KEY (tenant_id, actor_user_id) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `offline_sync_batches_tenant_id_device_id_foreign`: `FOREIGN KEY (tenant_id, device_id) REFERENCES offline_devices(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `offline_sync_batches_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- PRIMARY KEY `offline_sync_batches_pkey`: `PRIMARY KEY (id)`
- UNIQUE `offline_sync_batches_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `offline_sync_batches_device_idx`: `CREATE INDEX offline_sync_batches_device_idx ON public.offline_sync_batches USING btree (tenant_id, device_id, created_at)`
- `offline_sync_batches_pkey`: `CREATE UNIQUE INDEX offline_sync_batches_pkey ON public.offline_sync_batches USING btree (id)`
- `offline_sync_batches_tenant_id_id_unique`: `CREATE UNIQUE INDEX offline_sync_batches_tenant_id_id_unique ON public.offline_sync_batches USING btree (tenant_id, id)`

## `offline_sync_operations`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK |  |
| `tenant_id` | `uuid` | no |  |  |
| `device_id` | `uuid` | no |  |  |
| `batch_id` | `uuid` | no |  |  |
| `actor_user_id` | `uuid` | no |  |  |
| `operation_id` | `uuid` | no |  |  |
| `sequence` | `bigint` | no |  |  |
| `command_type` | `character varying(40)` | no |  |  |
| `payload_hash` | `character varying(64)` | no |  |  |
| `payload` | `jsonb` | no |  |  |
| `status` | `character varying(16)` | no |  | `'pending'::character varying` |
| `result` | `jsonb` | yes |  |  |
| `error_code` | `character varying(80)` | yes |  |  |
| `claim_token` | `uuid` | yes |  |  |
| `lease_expires_at` | `timestamp with time zone` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `processed_at` | `timestamp with time zone` | yes |  |  |

Constraints:
- CHECK `offline_sync_operations_command_valid`: `CHECK (command_type::text = ANY (ARRAY['stock.movement.record'::character varying, 'procurement.request.create'::character varying, 'finance.payment.create'::character varying]::text[]))`
- CHECK `offline_sync_operations_hash_valid`: `CHECK (payload_hash::text ~ '^[0-9a-f]{64}$'::text)`
- CHECK `offline_sync_operations_result_valid`: `CHECK ((status::text = ANY (ARRAY['applied'::character varying, 'conflict'::character varying, 'failed'::character varying]::text[])) = (result IS NOT NULL AND processed_at IS NOT NULL))`
- CHECK `offline_sync_operations_sequence_positive`: `CHECK (sequence > 0)`
- CHECK `offline_sync_operations_status_valid`: `CHECK (status::text = ANY (ARRAY['pending'::character varying, 'processing'::character varying, 'applied'::character varying, 'conflict'::character varying, 'failed'::character varying]::text[]))`
- FOREIGN KEY `offline_sync_operations_tenant_id_actor_user_id_foreign`: `FOREIGN KEY (tenant_id, actor_user_id) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `offline_sync_operations_tenant_id_batch_id_foreign`: `FOREIGN KEY (tenant_id, batch_id) REFERENCES offline_sync_batches(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `offline_sync_operations_tenant_id_device_id_foreign`: `FOREIGN KEY (tenant_id, device_id) REFERENCES offline_devices(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `offline_sync_operations_pkey`: `PRIMARY KEY (id)`
- UNIQUE `offline_sync_operations_device_sequence_unique`: `UNIQUE (tenant_id, device_id, sequence)`
- UNIQUE `offline_sync_operations_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `offline_sync_operations_tenant_operation_unique`: `UNIQUE (tenant_id, operation_id)`

Indexes:
- `offline_sync_operations_device_sequence_unique`: `CREATE UNIQUE INDEX offline_sync_operations_device_sequence_unique ON public.offline_sync_operations USING btree (tenant_id, device_id, sequence)`
- `offline_sync_operations_pending_idx`: `CREATE INDEX offline_sync_operations_pending_idx ON public.offline_sync_operations USING btree (tenant_id, device_id, status, sequence)`
- `offline_sync_operations_pkey`: `CREATE UNIQUE INDEX offline_sync_operations_pkey ON public.offline_sync_operations USING btree (id)`
- `offline_sync_operations_tenant_id_id_unique`: `CREATE UNIQUE INDEX offline_sync_operations_tenant_id_id_unique ON public.offline_sync_operations USING btree (tenant_id, id)`
- `offline_sync_operations_tenant_operation_unique`: `CREATE UNIQUE INDEX offline_sync_operations_tenant_operation_unique ON public.offline_sync_operations USING btree (tenant_id, operation_id)`

## `offline_sync_outbox`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `bigint` | no | PK | `nextval('offline_sync_outbox_id_seq'::regclass)` |
| `tenant_id` | `uuid` | no |  |  |
| `device_id` | `uuid` | no |  |  |
| `operation_id` | `uuid` | no |  |  |
| `event_type` | `character varying(40)` | no |  |  |
| `payload` | `jsonb` | no |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `acknowledged_at` | `timestamp with time zone` | yes |  |  |

Constraints:
- CHECK `offline_sync_outbox_event_nonempty`: `CHECK (btrim(event_type::text) <> ''::text)`
- FOREIGN KEY `offline_sync_outbox_tenant_id_device_id_foreign`: `FOREIGN KEY (tenant_id, device_id) REFERENCES offline_devices(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `offline_sync_outbox_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `offline_sync_outbox_tenant_id_operation_id_foreign`: `FOREIGN KEY (tenant_id, operation_id) REFERENCES offline_sync_operations(tenant_id, operation_id) ON DELETE RESTRICT`
- PRIMARY KEY `offline_sync_outbox_pkey`: `PRIMARY KEY (id)`
- UNIQUE `offline_sync_outbox_device_operation_unique`: `UNIQUE (tenant_id, device_id, operation_id)`

Indexes:
- `offline_sync_outbox_device_operation_unique`: `CREATE UNIQUE INDEX offline_sync_outbox_device_operation_unique ON public.offline_sync_outbox USING btree (tenant_id, device_id, operation_id)`
- `offline_sync_outbox_pending_idx`: `CREATE INDEX offline_sync_outbox_pending_idx ON public.offline_sync_outbox USING btree (tenant_id, device_id, acknowledged_at, id)`
- `offline_sync_outbox_pkey`: `CREATE UNIQUE INDEX offline_sync_outbox_pkey ON public.offline_sync_outbox USING btree (id)`

## `permissions`

Owner: `sigasp_migrator` | Tenant scoped: no | RLS: not enabled | Policies: 0

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `code` | `character varying(100)` | no | PK |  |
| `description` | `character varying(240)` | no |  |  |

Constraints:
- PRIMARY KEY `permissions_pkey`: `PRIMARY KEY (code)`

Indexes:
- `permissions_pkey`: `CREATE UNIQUE INDEX permissions_pkey ON public.permissions USING btree (code)`

## `procurement_quote_lines`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `request_id` | `uuid` | no |  |  |
| `quote_id` | `uuid` | no |  |  |
| `request_line_id` | `uuid` | no |  |  |
| `unit_price` | `numeric(18,4)` | no |  |  |
| `notes` | `text` | no |  | `''::text` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `procurement_quote_lines_price_nonnegative`: `CHECK (unit_price >= 0::numeric)`
- FOREIGN KEY `procurement_quote_lines_tenant_id_request_id_quote_id_foreign`: `FOREIGN KEY (tenant_id, request_id, quote_id) REFERENCES procurement_quotes(tenant_id, request_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `procurement_quote_lines_tenant_id_request_id_request_line_id_fo`: `FOREIGN KEY (tenant_id, request_id, request_line_id) REFERENCES purchase_request_lines(tenant_id, request_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `procurement_quote_lines_pkey`: `PRIMARY KEY (id)`
- UNIQUE `procurement_quote_lines_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `procurement_quote_lines_tenant_quote_line_unique`: `UNIQUE (tenant_id, quote_id, request_line_id)`

Indexes:
- `procurement_quote_lines_pkey`: `CREATE UNIQUE INDEX procurement_quote_lines_pkey ON public.procurement_quote_lines USING btree (id)`
- `procurement_quote_lines_tenant_id_id_unique`: `CREATE UNIQUE INDEX procurement_quote_lines_tenant_id_id_unique ON public.procurement_quote_lines USING btree (tenant_id, id)`
- `procurement_quote_lines_tenant_quote_line_unique`: `CREATE UNIQUE INDEX procurement_quote_lines_tenant_quote_line_unique ON public.procurement_quote_lines USING btree (tenant_id, quote_id, request_line_id)`

## `procurement_quotes`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `request_id` | `uuid` | no |  |  |
| `supplier_id` | `uuid` | no |  |  |
| `quote_reference` | `character varying(100)` | no |  |  |
| `currency` | `character varying(3)` | no |  |  |
| `delivery_days` | `integer` | no |  |  |
| `status` | `character varying(20)` | no |  | `'submitted'::character varying` |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `created_by` | `uuid` | yes |  |  |
| `awarded_at` | `timestamp with time zone` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `procurement_quotes_awarded_at_valid`: `CHECK ((status::text = 'awarded'::text) = (awarded_at IS NOT NULL))`
- CHECK `procurement_quotes_currency_valid`: `CHECK (currency::text ~ '^[A-Z]{3}$'::text)`
- CHECK `procurement_quotes_delivery_days_nonnegative`: `CHECK (delivery_days >= 0)`
- CHECK `procurement_quotes_status_valid`: `CHECK (status::text = ANY (ARRAY['submitted'::character varying, 'awarded'::character varying, 'rejected'::character varying]::text[]))`
- FOREIGN KEY `procurement_quotes_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `procurement_quotes_tenant_id_request_id_foreign`: `FOREIGN KEY (tenant_id, request_id) REFERENCES purchase_requests(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `procurement_quotes_tenant_id_supplier_id_foreign`: `FOREIGN KEY (tenant_id, supplier_id) REFERENCES procurement_suppliers(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `procurement_quotes_pkey`: `PRIMARY KEY (id)`
- UNIQUE `procurement_quotes_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `procurement_quotes_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`
- UNIQUE `procurement_quotes_tenant_request_id_unique`: `UNIQUE (tenant_id, request_id, id)`
- UNIQUE `procurement_quotes_tenant_request_supplier_unique`: `UNIQUE (tenant_id, request_id, supplier_id)`
- UNIQUE `procurement_quotes_tenant_supplier_reference_unique`: `UNIQUE (tenant_id, supplier_id, quote_reference)`

Indexes:
- `procurement_quotes_pkey`: `CREATE UNIQUE INDEX procurement_quotes_pkey ON public.procurement_quotes USING btree (id)`
- `procurement_quotes_tenant_id_id_unique`: `CREATE UNIQUE INDEX procurement_quotes_tenant_id_id_unique ON public.procurement_quotes USING btree (tenant_id, id)`
- `procurement_quotes_tenant_idempotency_unique`: `CREATE UNIQUE INDEX procurement_quotes_tenant_idempotency_unique ON public.procurement_quotes USING btree (tenant_id, idempotency_key)`
- `procurement_quotes_tenant_request_id_unique`: `CREATE UNIQUE INDEX procurement_quotes_tenant_request_id_unique ON public.procurement_quotes USING btree (tenant_id, request_id, id)`
- `procurement_quotes_tenant_request_status_idx`: `CREATE INDEX procurement_quotes_tenant_request_status_idx ON public.procurement_quotes USING btree (tenant_id, request_id, status)`
- `procurement_quotes_tenant_request_supplier_unique`: `CREATE UNIQUE INDEX procurement_quotes_tenant_request_supplier_unique ON public.procurement_quotes USING btree (tenant_id, request_id, supplier_id)`
- `procurement_quotes_tenant_supplier_reference_unique`: `CREATE UNIQUE INDEX procurement_quotes_tenant_supplier_reference_unique ON public.procurement_quotes USING btree (tenant_id, supplier_id, quote_reference)`

## `procurement_suppliers`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `code` | `character varying(80)` | no |  |  |
| `name` | `character varying(180)` | no |  |  |
| `email` | `character varying(254)` | yes |  |  |
| `phone` | `character varying(40)` | yes |  |  |
| `registration_number` | `character varying(100)` | yes |  |  |
| `is_active` | `boolean` | no |  | `true` |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `procurement_suppliers_name_nonempty`: `CHECK (length(TRIM(BOTH FROM name)) > 0)`
- FOREIGN KEY `procurement_suppliers_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `procurement_suppliers_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- PRIMARY KEY `procurement_suppliers_pkey`: `PRIMARY KEY (id)`
- UNIQUE `procurement_suppliers_tenant_code_unique`: `UNIQUE (tenant_id, code)`
- UNIQUE `procurement_suppliers_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `procurement_suppliers_pkey`: `CREATE UNIQUE INDEX procurement_suppliers_pkey ON public.procurement_suppliers USING btree (id)`
- `procurement_suppliers_tenant_code_unique`: `CREATE UNIQUE INDEX procurement_suppliers_tenant_code_unique ON public.procurement_suppliers USING btree (tenant_id, code)`
- `procurement_suppliers_tenant_id_id_unique`: `CREATE UNIQUE INDEX procurement_suppliers_tenant_id_id_unique ON public.procurement_suppliers USING btree (tenant_id, id)`

## `product_lots`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `product_id` | `uuid` | no |  |  |
| `lot_number` | `character varying(100)` | no |  |  |
| `manufactured_on` | `date` | yes |  |  |
| `expires_on` | `date` | yes |  |  |
| `status` | `character varying(16)` | no |  | `'active'::character varying` |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `recall_reason` | `text` | yes |  |  |
| `recalled_by` | `uuid` | yes |  |  |
| `recalled_at` | `timestamp with time zone` | yes |  |  |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `product_lots_date_order_valid`: `CHECK (expires_on IS NULL OR manufactured_on IS NULL OR manufactured_on <= expires_on)`
- CHECK `product_lots_idempotency_nonempty`: `CHECK (btrim(idempotency_key::text) <> ''::text)`
- CHECK `product_lots_number_normalized`: `CHECK (lot_number::text = upper(btrim(lot_number::text)) AND btrim(lot_number::text) <> ''::text)`
- CHECK `product_lots_recall_fields_valid`: `CHECK ((status::text = 'recalled'::text) = (recall_reason IS NOT NULL AND btrim(recall_reason) <> ''::text AND recalled_at IS NOT NULL))`
- CHECK `product_lots_status_valid`: `CHECK (status::text = ANY (ARRAY['active'::character varying, 'recalled'::character varying]::text[]))`
- FOREIGN KEY `product_lots_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `product_lots_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `product_lots_tenant_id_product_id_foreign`: `FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `product_lots_tenant_id_recalled_by_foreign`: `FOREIGN KEY (tenant_id, recalled_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `product_lots_pkey`: `PRIMARY KEY (id)`
- UNIQUE `product_lots_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `product_lots_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`
- UNIQUE `product_lots_tenant_product_id_unique`: `UNIQUE (tenant_id, product_id, id)`
- UNIQUE `product_lots_tenant_product_number_unique`: `UNIQUE (tenant_id, product_id, lot_number)`

Indexes:
- `product_lots_pkey`: `CREATE UNIQUE INDEX product_lots_pkey ON public.product_lots USING btree (id)`
- `product_lots_tenant_id_id_unique`: `CREATE UNIQUE INDEX product_lots_tenant_id_id_unique ON public.product_lots USING btree (tenant_id, id)`
- `product_lots_tenant_idempotency_unique`: `CREATE UNIQUE INDEX product_lots_tenant_idempotency_unique ON public.product_lots USING btree (tenant_id, idempotency_key)`
- `product_lots_tenant_product_expiry_idx`: `CREATE INDEX product_lots_tenant_product_expiry_idx ON public.product_lots USING btree (tenant_id, product_id, expires_on, lot_number)`
- `product_lots_tenant_product_id_unique`: `CREATE UNIQUE INDEX product_lots_tenant_product_id_unique ON public.product_lots USING btree (tenant_id, product_id, id)`
- `product_lots_tenant_product_number_unique`: `CREATE UNIQUE INDEX product_lots_tenant_product_number_unique ON public.product_lots USING btree (tenant_id, product_id, lot_number)`

## `products`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `sku` | `character varying(80)` | no |  |  |
| `name` | `character varying(180)` | no |  |  |
| `description` | `text` | no |  | `''::text` |
| `unit` | `character varying(40)` | no |  | `'unit'::character varying` |
| `is_active` | `boolean` | no |  | `true` |
| `metadata` | `jsonb` | no |  | `'{}'::jsonb` |
| `created_by` | `uuid` | yes |  |  |
| `updated_by` | `uuid` | yes |  |  |
| `workflow_instance_id` | `uuid` | yes |  |  |
| `audit_version` | `integer` | no |  | `1` |
| `version` | `integer` | no |  | `1` |
| `deleted_at` | `timestamp with time zone` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `lot_tracking_enabled` | `boolean` | no |  | `false` |
| `expiry_tracking_enabled` | `boolean` | no |  | `false` |

Constraints:
- CHECK `products_expiry_requires_lot_tracking`: `CHECK (NOT expiry_tracking_enabled OR lot_tracking_enabled)`
- FOREIGN KEY `products_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `products_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `products_tenant_id_updated_by_foreign`: `FOREIGN KEY (tenant_id, updated_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `products_pkey`: `PRIMARY KEY (id)`
- UNIQUE `products_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `products_tenant_sku_unique`: `UNIQUE (tenant_id, sku)`

Indexes:
- `products_pkey`: `CREATE UNIQUE INDEX products_pkey ON public.products USING btree (id)`
- `products_tenant_active_sku_idx`: `CREATE INDEX products_tenant_active_sku_idx ON public.products USING btree (tenant_id, is_active, sku)`
- `products_tenant_id_id_unique`: `CREATE UNIQUE INDEX products_tenant_id_id_unique ON public.products USING btree (tenant_id, id)`
- `products_tenant_sku_unique`: `CREATE UNIQUE INDEX products_tenant_sku_unique ON public.products USING btree (tenant_id, sku)`

## `purchase_order_lines`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `purchase_order_id` | `uuid` | no |  |  |
| `request_line_id` | `uuid` | no |  |  |
| `product_id` | `uuid` | yes |  |  |
| `line_number` | `integer` | no |  |  |
| `description` | `text` | no |  |  |
| `quantity` | `numeric(18,3)` | no |  |  |
| `unit` | `character varying(40)` | no |  |  |
| `unit_price` | `numeric(18,4)` | no |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `purchase_order_lines_number_positive`: `CHECK (line_number > 0)`
- CHECK `purchase_order_lines_price_nonnegative`: `CHECK (unit_price >= 0::numeric)`
- CHECK `purchase_order_lines_quantity_positive`: `CHECK (quantity > 0::numeric)`
- FOREIGN KEY `purchase_order_lines_tenant_id_product_id_foreign`: `FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_order_lines_tenant_id_purchase_order_id_foreign`: `FOREIGN KEY (tenant_id, purchase_order_id) REFERENCES purchase_orders(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_order_lines_tenant_id_request_line_id_foreign`: `FOREIGN KEY (tenant_id, request_line_id) REFERENCES purchase_request_lines(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `purchase_order_lines_pkey`: `PRIMARY KEY (id)`
- UNIQUE `purchase_order_lines_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `purchase_order_lines_tenant_order_id_unique`: `UNIQUE (tenant_id, purchase_order_id, id)`
- UNIQUE `purchase_order_lines_tenant_order_line_number_unique`: `UNIQUE (tenant_id, purchase_order_id, line_number)`
- UNIQUE `purchase_order_lines_tenant_order_request_line_unique`: `UNIQUE (tenant_id, purchase_order_id, request_line_id)`

Indexes:
- `purchase_order_lines_pkey`: `CREATE UNIQUE INDEX purchase_order_lines_pkey ON public.purchase_order_lines USING btree (id)`
- `purchase_order_lines_tenant_id_id_unique`: `CREATE UNIQUE INDEX purchase_order_lines_tenant_id_id_unique ON public.purchase_order_lines USING btree (tenant_id, id)`
- `purchase_order_lines_tenant_order_id_unique`: `CREATE UNIQUE INDEX purchase_order_lines_tenant_order_id_unique ON public.purchase_order_lines USING btree (tenant_id, purchase_order_id, id)`
- `purchase_order_lines_tenant_order_line_number_unique`: `CREATE UNIQUE INDEX purchase_order_lines_tenant_order_line_number_unique ON public.purchase_order_lines USING btree (tenant_id, purchase_order_id, line_number)`
- `purchase_order_lines_tenant_order_request_line_unique`: `CREATE UNIQUE INDEX purchase_order_lines_tenant_order_request_line_unique ON public.purchase_order_lines USING btree (tenant_id, purchase_order_id, request_line_id)`

## `purchase_orders`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `request_id` | `uuid` | no |  |  |
| `quote_id` | `uuid` | no |  |  |
| `supplier_id` | `uuid` | no |  |  |
| `order_number` | `character varying(80)` | no |  |  |
| `currency` | `character varying(3)` | no |  |  |
| `total_amount` | `numeric(18,2)` | no |  |  |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `purchase_orders_amount_nonnegative`: `CHECK (total_amount >= 0::numeric)`
- CHECK `purchase_orders_currency_valid`: `CHECK (currency::text ~ '^[A-Z]{3}$'::text)`
- FOREIGN KEY `purchase_orders_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_orders_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_orders_tenant_id_request_id_quote_id_foreign`: `FOREIGN KEY (tenant_id, request_id, quote_id) REFERENCES procurement_quotes(tenant_id, request_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_orders_tenant_id_supplier_id_foreign`: `FOREIGN KEY (tenant_id, supplier_id) REFERENCES procurement_suppliers(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `purchase_orders_pkey`: `PRIMARY KEY (id)`
- TRIGGER CONSTRAINT `purchase_orders_valid_on_commit`: `TRIGGER DEFERRABLE INITIALLY DEFERRED`
- UNIQUE `purchase_orders_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `purchase_orders_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`
- UNIQUE `purchase_orders_tenant_number_unique`: `UNIQUE (tenant_id, order_number)`
- UNIQUE `purchase_orders_tenant_quote_unique`: `UNIQUE (tenant_id, quote_id)`
- UNIQUE `purchase_orders_tenant_request_unique`: `UNIQUE (tenant_id, request_id)`

Indexes:
- `purchase_orders_pkey`: `CREATE UNIQUE INDEX purchase_orders_pkey ON public.purchase_orders USING btree (id)`
- `purchase_orders_tenant_id_id_unique`: `CREATE UNIQUE INDEX purchase_orders_tenant_id_id_unique ON public.purchase_orders USING btree (tenant_id, id)`
- `purchase_orders_tenant_idempotency_unique`: `CREATE UNIQUE INDEX purchase_orders_tenant_idempotency_unique ON public.purchase_orders USING btree (tenant_id, idempotency_key)`
- `purchase_orders_tenant_number_unique`: `CREATE UNIQUE INDEX purchase_orders_tenant_number_unique ON public.purchase_orders USING btree (tenant_id, order_number)`
- `purchase_orders_tenant_quote_unique`: `CREATE UNIQUE INDEX purchase_orders_tenant_quote_unique ON public.purchase_orders USING btree (tenant_id, quote_id)`
- `purchase_orders_tenant_request_unique`: `CREATE UNIQUE INDEX purchase_orders_tenant_request_unique ON public.purchase_orders USING btree (tenant_id, request_id)`

## `purchase_receipt_lines`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `receipt_id` | `uuid` | no |  |  |
| `purchase_order_id` | `uuid` | no |  |  |
| `purchase_order_line_id` | `uuid` | no |  |  |
| `quantity_received` | `numeric(18,3)` | no |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `purchase_receipt_lines_quantity_positive`: `CHECK (quantity_received > 0::numeric)`
- FOREIGN KEY `purchase_receipt_lines_tenant_id_purchase_order_id_purchase_ord`: `FOREIGN KEY (tenant_id, purchase_order_id, purchase_order_line_id) REFERENCES purchase_order_lines(tenant_id, purchase_order_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_receipt_lines_tenant_id_receipt_id_foreign`: `FOREIGN KEY (tenant_id, receipt_id) REFERENCES purchase_receipts(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `purchase_receipt_lines_pkey`: `PRIMARY KEY (id)`
- UNIQUE `purchase_receipt_lines_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `purchase_receipt_lines_tenant_receipt_order_line_unique`: `UNIQUE (tenant_id, receipt_id, purchase_order_line_id)`

Indexes:
- `purchase_receipt_lines_pkey`: `CREATE UNIQUE INDEX purchase_receipt_lines_pkey ON public.purchase_receipt_lines USING btree (id)`
- `purchase_receipt_lines_tenant_id_id_unique`: `CREATE UNIQUE INDEX purchase_receipt_lines_tenant_id_id_unique ON public.purchase_receipt_lines USING btree (tenant_id, id)`
- `purchase_receipt_lines_tenant_receipt_order_line_unique`: `CREATE UNIQUE INDEX purchase_receipt_lines_tenant_receipt_order_line_unique ON public.purchase_receipt_lines USING btree (tenant_id, receipt_id, purchase_order_line_id)`

## `purchase_receipts`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `purchase_order_id` | `uuid` | no |  |  |
| `receipt_number` | `character varying(100)` | no |  |  |
| `received_on` | `date` | no |  |  |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `notes` | `text` | no |  | `''::text` |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `purchase_receipts_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_receipts_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_receipts_tenant_id_purchase_order_id_foreign`: `FOREIGN KEY (tenant_id, purchase_order_id) REFERENCES purchase_orders(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `purchase_receipts_pkey`: `PRIMARY KEY (id)`
- TRIGGER CONSTRAINT `purchase_receipts_valid_on_commit`: `TRIGGER DEFERRABLE INITIALLY DEFERRED`
- UNIQUE `purchase_receipts_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `purchase_receipts_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`
- UNIQUE `purchase_receipts_tenant_number_unique`: `UNIQUE (tenant_id, receipt_number)`

Indexes:
- `purchase_receipts_pkey`: `CREATE UNIQUE INDEX purchase_receipts_pkey ON public.purchase_receipts USING btree (id)`
- `purchase_receipts_tenant_id_id_unique`: `CREATE UNIQUE INDEX purchase_receipts_tenant_id_id_unique ON public.purchase_receipts USING btree (tenant_id, id)`
- `purchase_receipts_tenant_idempotency_unique`: `CREATE UNIQUE INDEX purchase_receipts_tenant_idempotency_unique ON public.purchase_receipts USING btree (tenant_id, idempotency_key)`
- `purchase_receipts_tenant_number_unique`: `CREATE UNIQUE INDEX purchase_receipts_tenant_number_unique ON public.purchase_receipts USING btree (tenant_id, receipt_number)`

## `purchase_request_lines`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `request_id` | `uuid` | no |  |  |
| `line_number` | `integer` | no |  |  |
| `product_id` | `uuid` | yes |  |  |
| `description` | `text` | no |  |  |
| `quantity` | `numeric(18,3)` | no |  |  |
| `unit` | `character varying(40)` | no |  |  |
| `estimated_unit_price` | `numeric(18,4)` | yes |  |  |
| `specifications` | `jsonb` | no |  | `'{}'::jsonb` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `purchase_request_lines_description_nonempty`: `CHECK (length(TRIM(BOTH FROM description)) > 0)`
- CHECK `purchase_request_lines_estimate_nonnegative`: `CHECK (estimated_unit_price IS NULL OR estimated_unit_price >= 0::numeric)`
- CHECK `purchase_request_lines_number_positive`: `CHECK (line_number > 0)`
- CHECK `purchase_request_lines_quantity_positive`: `CHECK (quantity > 0::numeric)`
- FOREIGN KEY `purchase_request_lines_tenant_id_product_id_foreign`: `FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_request_lines_tenant_id_request_id_foreign`: `FOREIGN KEY (tenant_id, request_id) REFERENCES purchase_requests(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `purchase_request_lines_pkey`: `PRIMARY KEY (id)`
- UNIQUE `purchase_request_lines_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `purchase_request_lines_tenant_request_id_unique`: `UNIQUE (tenant_id, request_id, id)`
- UNIQUE `purchase_request_lines_tenant_request_line_unique`: `UNIQUE (tenant_id, request_id, line_number)`

Indexes:
- `purchase_request_lines_pkey`: `CREATE UNIQUE INDEX purchase_request_lines_pkey ON public.purchase_request_lines USING btree (id)`
- `purchase_request_lines_tenant_id_id_unique`: `CREATE UNIQUE INDEX purchase_request_lines_tenant_id_id_unique ON public.purchase_request_lines USING btree (tenant_id, id)`
- `purchase_request_lines_tenant_request_id_unique`: `CREATE UNIQUE INDEX purchase_request_lines_tenant_request_id_unique ON public.purchase_request_lines USING btree (tenant_id, request_id, id)`
- `purchase_request_lines_tenant_request_idx`: `CREATE INDEX purchase_request_lines_tenant_request_idx ON public.purchase_request_lines USING btree (tenant_id, request_id, line_number)`
- `purchase_request_lines_tenant_request_line_unique`: `CREATE UNIQUE INDEX purchase_request_lines_tenant_request_line_unique ON public.purchase_request_lines USING btree (tenant_id, request_id, line_number)`

## `purchase_requests`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `code` | `character varying(80)` | no |  |  |
| `title` | `character varying(180)` | no |  |  |
| `description` | `text` | no |  | `''::text` |
| `currency` | `character varying(3)` | no |  | `'EUR'::character varying` |
| `required_by` | `date` | yes |  |  |
| `status` | `character varying(20)` | no |  | `'open'::character varying` |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `created_by` | `uuid` | yes |  |  |
| `approval_instance_id` | `uuid` | yes |  |  |
| `awarded_quote_id` | `uuid` | yes |  |  |
| `award_idempotency_key` | `character varying(128)` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `purchase_requests_award_fields_valid`: `CHECK ((status::text = 'awarded'::text) = (awarded_quote_id IS NOT NULL AND award_idempotency_key IS NOT NULL))`
- CHECK `purchase_requests_currency_valid`: `CHECK (currency::text ~ '^[A-Z]{3}$'::text)`
- CHECK `purchase_requests_status_valid`: `CHECK (status::text = ANY (ARRAY['open'::character varying, 'awarded'::character varying]::text[]))`
- FOREIGN KEY `purchase_requests_tenant_id_approval_instance_id_foreign`: `FOREIGN KEY (tenant_id, approval_instance_id) REFERENCES workflow_instances(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_requests_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_requests_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `purchase_requests_tenant_id_id_awarded_quote_id_foreign`: `FOREIGN KEY (tenant_id, id, awarded_quote_id) REFERENCES procurement_quotes(tenant_id, request_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `purchase_requests_pkey`: `PRIMARY KEY (id)`
- UNIQUE `purchase_requests_tenant_award_idempotency_unique`: `UNIQUE (tenant_id, award_idempotency_key)`
- UNIQUE `purchase_requests_tenant_code_unique`: `UNIQUE (tenant_id, code)`
- UNIQUE `purchase_requests_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `purchase_requests_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`

Indexes:
- `purchase_requests_pkey`: `CREATE UNIQUE INDEX purchase_requests_pkey ON public.purchase_requests USING btree (id)`
- `purchase_requests_tenant_award_idempotency_unique`: `CREATE UNIQUE INDEX purchase_requests_tenant_award_idempotency_unique ON public.purchase_requests USING btree (tenant_id, award_idempotency_key)`
- `purchase_requests_tenant_code_unique`: `CREATE UNIQUE INDEX purchase_requests_tenant_code_unique ON public.purchase_requests USING btree (tenant_id, code)`
- `purchase_requests_tenant_id_id_unique`: `CREATE UNIQUE INDEX purchase_requests_tenant_id_id_unique ON public.purchase_requests USING btree (tenant_id, id)`
- `purchase_requests_tenant_idempotency_unique`: `CREATE UNIQUE INDEX purchase_requests_tenant_idempotency_unique ON public.purchase_requests USING btree (tenant_id, idempotency_key)`
- `purchase_requests_tenant_status_created_idx`: `CREATE INDEX purchase_requests_tenant_status_created_idx ON public.purchase_requests USING btree (tenant_id, status, created_at)`

## `refresh_tokens`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK |  |
| `tenant_id` | `uuid` | no |  |  |
| `session_id` | `uuid` | no |  |  |
| `token_hash` | `character varying(64)` | no |  |  |
| `expires_at` | `timestamp with time zone` | no |  |  |
| `revoked_at` | `timestamp with time zone` | yes |  |  |
| `replaced_by_id` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `refresh_tokens_tenant_id_session_id_foreign`: `FOREIGN KEY (tenant_id, session_id) REFERENCES auth_sessions(tenant_id, id) ON DELETE CASCADE`
- PRIMARY KEY `refresh_tokens_pkey`: `PRIMARY KEY (id)`
- UNIQUE `refresh_tokens_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `refresh_tokens_token_hash_unique`: `UNIQUE (token_hash)`

Indexes:
- `refresh_tokens_pkey`: `CREATE UNIQUE INDEX refresh_tokens_pkey ON public.refresh_tokens USING btree (id)`
- `refresh_tokens_tenant_id_id_unique`: `CREATE UNIQUE INDEX refresh_tokens_tenant_id_id_unique ON public.refresh_tokens USING btree (tenant_id, id)`
- `refresh_tokens_tenant_session_expiry_idx`: `CREATE INDEX refresh_tokens_tenant_session_expiry_idx ON public.refresh_tokens USING btree (tenant_id, session_id, expires_at)`
- `refresh_tokens_token_hash_unique`: `CREATE UNIQUE INDEX refresh_tokens_token_hash_unique ON public.refresh_tokens USING btree (token_hash)`

## `role_permissions`

Owner: `sigasp_migrator` | Tenant scoped: no | RLS: not enabled | Policies: 0

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `role_code` | `character varying(80)` | no | PK |  |
| `permission_code` | `character varying(100)` | no | PK |  |

Constraints:
- FOREIGN KEY `role_permissions_permission_code_foreign`: `FOREIGN KEY (permission_code) REFERENCES permissions(code) ON DELETE CASCADE`
- FOREIGN KEY `role_permissions_role_code_foreign`: `FOREIGN KEY (role_code) REFERENCES roles(code) ON DELETE CASCADE`
- PRIMARY KEY `role_permissions_pkey`: `PRIMARY KEY (role_code, permission_code)`

Indexes:
- `role_permissions_pkey`: `CREATE UNIQUE INDEX role_permissions_pkey ON public.role_permissions USING btree (role_code, permission_code)`

## `roles`

Owner: `sigasp_migrator` | Tenant scoped: no | RLS: not enabled | Policies: 0

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `code` | `character varying(80)` | no | PK |  |
| `name` | `character varying(160)` | no |  |  |
| `description` | `character varying(240)` | no |  |  |

Constraints:
- PRIMARY KEY `roles_pkey`: `PRIMARY KEY (code)`

Indexes:
- `roles_pkey`: `CREATE UNIQUE INDEX roles_pkey ON public.roles USING btree (code)`

## `stock_entries`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `product_id` | `uuid` | no |  |  |
| `operation` | `character varying(3)` | no |  |  |
| `quantity` | `integer` | no |  |  |
| `reference_code` | `character varying(120)` | yes |  |  |
| `reason` | `text` | no |  |  |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `created_by` | `uuid` | yes |  |  |
| `workflow_instance_id` | `uuid` | yes |  |  |
| `audit_version` | `integer` | no |  | `1` |
| `metadata` | `jsonb` | no |  | `'{}'::jsonb` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `location_id` | `uuid` | yes |  |  |
| `lot_id` | `uuid` | yes |  |  |

Constraints:
- CHECK `stock_entries_operation_valid`: `CHECK (operation::text = ANY (ARRAY['IN'::character varying, 'OUT'::character varying]::text[]))`
- CHECK `stock_entries_quantity_positive`: `CHECK (quantity > 0)`
- FOREIGN KEY `stock_entries_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_entries_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_entries_tenant_id_product_id_foreign`: `FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_entries_tenant_location_fk`: `FOREIGN KEY (tenant_id, location_id) REFERENCES warehouse_locations(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_entries_tenant_product_lot_fk`: `FOREIGN KEY (tenant_id, product_id, lot_id) REFERENCES product_lots(tenant_id, product_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `stock_entries_pkey`: `PRIMARY KEY (id)`
- UNIQUE `stock_entries_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`

Indexes:
- `stock_entries_pkey`: `CREATE UNIQUE INDEX stock_entries_pkey ON public.stock_entries USING btree (id)`
- `stock_entries_tenant_idempotency_unique`: `CREATE UNIQUE INDEX stock_entries_tenant_idempotency_unique ON public.stock_entries USING btree (tenant_id, idempotency_key)`
- `stock_entries_tenant_product_created_idx`: `CREATE INDEX stock_entries_tenant_product_created_idx ON public.stock_entries USING btree (tenant_id, product_id, created_at, id)`
- `stock_entries_tenant_product_location_created_idx`: `CREATE INDEX stock_entries_tenant_product_location_created_idx ON public.stock_entries USING btree (tenant_id, product_id, location_id, created_at, id)`
- `stock_entries_tenant_product_lot_location_idx`: `CREATE INDEX stock_entries_tenant_product_lot_location_idx ON public.stock_entries USING btree (tenant_id, product_id, lot_id, location_id, created_at)`

## `stock_transfer_lines`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `transfer_id` | `uuid` | no |  |  |
| `product_id` | `uuid` | no |  |  |
| `quantity` | `integer` | no |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `lot_id` | `uuid` | yes |  |  |

Constraints:
- CHECK `stock_transfer_lines_quantity_positive`: `CHECK (quantity > 0)`
- FOREIGN KEY `stock_transfer_lines_tenant_id_product_id_foreign`: `FOREIGN KEY (tenant_id, product_id) REFERENCES products(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_transfer_lines_tenant_id_transfer_id_foreign`: `FOREIGN KEY (tenant_id, transfer_id) REFERENCES stock_transfers(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_transfer_lines_tenant_product_lot_fk`: `FOREIGN KEY (tenant_id, product_id, lot_id) REFERENCES product_lots(tenant_id, product_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `stock_transfer_lines_pkey`: `PRIMARY KEY (id)`
- UNIQUE `stock_transfer_lines_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `stock_transfer_lines_pkey`: `CREATE UNIQUE INDEX stock_transfer_lines_pkey ON public.stock_transfer_lines USING btree (id)`
- `stock_transfer_lines_tenant_id_id_unique`: `CREATE UNIQUE INDEX stock_transfer_lines_tenant_id_id_unique ON public.stock_transfer_lines USING btree (tenant_id, id)`
- `stock_transfer_lines_tenant_product_lot_unique`: `CREATE UNIQUE INDEX stock_transfer_lines_tenant_product_lot_unique ON public.stock_transfer_lines USING btree (tenant_id, transfer_id, product_id, lot_id) WHERE (lot_id IS NOT NULL)`
- `stock_transfer_lines_tenant_product_untracked_unique`: `CREATE UNIQUE INDEX stock_transfer_lines_tenant_product_untracked_unique ON public.stock_transfer_lines USING btree (tenant_id, transfer_id, product_id) WHERE (lot_id IS NULL)`

## `stock_transfers`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `warehouse_id` | `uuid` | no |  |  |
| `source_location_id` | `uuid` | no |  |  |
| `destination_location_id` | `uuid` | no |  |  |
| `status` | `character varying(16)` | no |  | `'pending'::character varying` |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `reason` | `text` | no |  |  |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `executed_at` | `timestamp with time zone` | yes |  |  |
| `cancelled_at` | `timestamp with time zone` | yes |  |  |
| `destination_warehouse_id` | `uuid` | no |  |  |

Constraints:
- CHECK `stock_transfers_locations_differ`: `CHECK (source_location_id <> destination_location_id)`
- CHECK `stock_transfers_status_valid`: `CHECK (status::text = ANY (ARRAY['pending'::character varying, 'completed'::character varying, 'cancelled'::character varying]::text[]))`
- FOREIGN KEY `stock_transfers_destination_location_scope_fk`: `FOREIGN KEY (tenant_id, destination_warehouse_id, destination_location_id) REFERENCES warehouse_locations(tenant_id, warehouse_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_transfers_destination_warehouse_fk`: `FOREIGN KEY (tenant_id, destination_warehouse_id) REFERENCES warehouses(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_transfers_source_location_scope_fk`: `FOREIGN KEY (tenant_id, warehouse_id, source_location_id) REFERENCES warehouse_locations(tenant_id, warehouse_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_transfers_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_transfers_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `stock_transfers_tenant_id_warehouse_id_foreign`: `FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `stock_transfers_pkey`: `PRIMARY KEY (id)`
- TRIGGER CONSTRAINT `stock_transfers_require_line`: `TRIGGER DEFERRABLE INITIALLY DEFERRED`
- UNIQUE `stock_transfers_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `stock_transfers_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`

Indexes:
- `stock_transfers_pkey`: `CREATE UNIQUE INDEX stock_transfers_pkey ON public.stock_transfers USING btree (id)`
- `stock_transfers_tenant_id_id_unique`: `CREATE UNIQUE INDEX stock_transfers_tenant_id_id_unique ON public.stock_transfers USING btree (tenant_id, id)`
- `stock_transfers_tenant_idempotency_unique`: `CREATE UNIQUE INDEX stock_transfers_tenant_idempotency_unique ON public.stock_transfers USING btree (tenant_id, idempotency_key)`
- `stock_transfers_tenant_status_created_idx`: `CREATE INDEX stock_transfers_tenant_status_created_idx ON public.stock_transfers USING btree (tenant_id, status, created_at, id)`

## `supplier_invoice_lines`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `invoice_id` | `uuid` | no |  |  |
| `purchase_order_id` | `uuid` | no |  |  |
| `purchase_order_line_id` | `uuid` | no |  |  |
| `quantity_invoiced` | `numeric(18,3)` | no |  |  |
| `unit_price` | `numeric(18,4)` | no |  |  |
| `line_amount` | `numeric(18,2)` | no |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `supplier_invoice_lines_amount_matches_price`: `CHECK (line_amount = round(quantity_invoiced * unit_price, 2))`
- CHECK `supplier_invoice_lines_amount_nonnegative`: `CHECK (line_amount >= 0::numeric)`
- CHECK `supplier_invoice_lines_price_nonnegative`: `CHECK (unit_price >= 0::numeric)`
- CHECK `supplier_invoice_lines_quantity_positive`: `CHECK (quantity_invoiced > 0::numeric)`
- FOREIGN KEY `supplier_invoice_lines_tenant_id_invoice_id_foreign`: `FOREIGN KEY (tenant_id, invoice_id) REFERENCES supplier_invoices(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `supplier_invoice_lines_tenant_id_purchase_order_id_purchase_ord`: `FOREIGN KEY (tenant_id, purchase_order_id, purchase_order_line_id) REFERENCES purchase_order_lines(tenant_id, purchase_order_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `supplier_invoice_lines_pkey`: `PRIMARY KEY (id)`
- UNIQUE `supplier_invoice_lines_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `supplier_invoice_lines_tenant_invoice_order_line_unique`: `UNIQUE (tenant_id, invoice_id, purchase_order_line_id)`

Indexes:
- `supplier_invoice_lines_pkey`: `CREATE UNIQUE INDEX supplier_invoice_lines_pkey ON public.supplier_invoice_lines USING btree (id)`
- `supplier_invoice_lines_tenant_id_id_unique`: `CREATE UNIQUE INDEX supplier_invoice_lines_tenant_id_id_unique ON public.supplier_invoice_lines USING btree (tenant_id, id)`
- `supplier_invoice_lines_tenant_invoice_order_line_unique`: `CREATE UNIQUE INDEX supplier_invoice_lines_tenant_invoice_order_line_unique ON public.supplier_invoice_lines USING btree (tenant_id, invoice_id, purchase_order_line_id)`

## `supplier_invoices`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `purchase_order_id` | `uuid` | no |  |  |
| `supplier_id` | `uuid` | no |  |  |
| `invoice_number` | `character varying(120)` | no |  |  |
| `invoice_date` | `date` | no |  |  |
| `currency` | `character varying(3)` | no |  |  |
| `total_amount` | `numeric(18,2)` | no |  |  |
| `status` | `character varying(24)` | no |  |  |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `exception_approval_instance_id` | `uuid` | yes |  |  |
| `accepted_by` | `uuid` | yes |  |  |
| `accepted_at` | `timestamp with time zone` | yes |  |  |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `supplier_invoices_amount_nonnegative`: `CHECK (total_amount >= 0::numeric)`
- CHECK `supplier_invoices_currency_valid`: `CHECK (currency::text ~ '^[A-Z]{3}$'::text)`
- CHECK `supplier_invoices_exception_acceptance_valid`: `CHECK (status::text = 'exception_accepted'::text AND accepted_by IS NOT NULL AND accepted_at IS NOT NULL OR status::text <> 'exception_accepted'::text AND accepted_by IS NULL AND accepted_at IS NULL)`
- CHECK `supplier_invoices_pending_requires_workflow`: `CHECK (status::text <> 'exception_pending'::text OR exception_approval_instance_id IS NOT NULL)`
- CHECK `supplier_invoices_status_valid`: `CHECK (status::text = ANY (ARRAY['matched'::character varying, 'exception_pending'::character varying, 'exception_accepted'::character varying]::text[]))`
- FOREIGN KEY `supplier_invoices_tenant_id_accepted_by_foreign`: `FOREIGN KEY (tenant_id, accepted_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `supplier_invoices_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `supplier_invoices_tenant_id_exception_approval_instance_id_fore`: `FOREIGN KEY (tenant_id, exception_approval_instance_id) REFERENCES workflow_instances(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `supplier_invoices_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `supplier_invoices_tenant_id_purchase_order_id_foreign`: `FOREIGN KEY (tenant_id, purchase_order_id) REFERENCES purchase_orders(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `supplier_invoices_tenant_id_supplier_id_foreign`: `FOREIGN KEY (tenant_id, supplier_id) REFERENCES procurement_suppliers(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `supplier_invoices_pkey`: `PRIMARY KEY (id)`
- TRIGGER CONSTRAINT `supplier_invoices_valid_on_commit`: `TRIGGER DEFERRABLE INITIALLY DEFERRED`
- UNIQUE `supplier_invoices_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `supplier_invoices_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`
- UNIQUE `supplier_invoices_tenant_supplier_number_unique`: `UNIQUE (tenant_id, supplier_id, invoice_number)`

Indexes:
- `supplier_invoices_order_date_idx`: `CREATE INDEX supplier_invoices_order_date_idx ON public.supplier_invoices USING btree (tenant_id, purchase_order_id, invoice_date)`
- `supplier_invoices_pkey`: `CREATE UNIQUE INDEX supplier_invoices_pkey ON public.supplier_invoices USING btree (id)`
- `supplier_invoices_tenant_id_id_unique`: `CREATE UNIQUE INDEX supplier_invoices_tenant_id_id_unique ON public.supplier_invoices USING btree (tenant_id, id)`
- `supplier_invoices_tenant_idempotency_unique`: `CREATE UNIQUE INDEX supplier_invoices_tenant_idempotency_unique ON public.supplier_invoices USING btree (tenant_id, idempotency_key)`
- `supplier_invoices_tenant_supplier_number_unique`: `CREATE UNIQUE INDEX supplier_invoices_tenant_supplier_number_unique ON public.supplier_invoices USING btree (tenant_id, supplier_id, invoice_number)`

## `tenants`

Owner: `sigasp_migrator` | Tenant scoped: no | RLS: not enabled | Policies: 0

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `code` | `character varying(80)` | no |  |  |
| `name` | `character varying(180)` | no |  |  |
| `is_active` | `boolean` | no |  | `true` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- PRIMARY KEY `tenants_pkey`: `PRIMARY KEY (id)`
- UNIQUE `tenants_code_unique`: `UNIQUE (code)`

Indexes:
- `tenants_code_unique`: `CREATE UNIQUE INDEX tenants_code_unique ON public.tenants USING btree (code)`
- `tenants_pkey`: `CREATE UNIQUE INDEX tenants_pkey ON public.tenants USING btree (id)`

## `user_roles`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `tenant_id` | `uuid` | no | PK |  |
| `user_id` | `uuid` | no | PK |  |
| `role_code` | `character varying(80)` | no | PK |  |
| `assigned_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `user_roles_role_code_foreign`: `FOREIGN KEY (role_code) REFERENCES roles(code) ON DELETE RESTRICT`
- FOREIGN KEY `user_roles_tenant_id_assigned_by_foreign`: `FOREIGN KEY (tenant_id, assigned_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `user_roles_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- FOREIGN KEY `user_roles_tenant_id_user_id_foreign`: `FOREIGN KEY (tenant_id, user_id) REFERENCES users(tenant_id, id) ON DELETE CASCADE`
- PRIMARY KEY `user_roles_pkey`: `PRIMARY KEY (tenant_id, user_id, role_code)`

Indexes:
- `user_roles_pkey`: `CREATE UNIQUE INDEX user_roles_pkey ON public.user_roles USING btree (tenant_id, user_id, role_code)`
- `user_roles_tenant_role_idx`: `CREATE INDEX user_roles_tenant_role_idx ON public.user_roles USING btree (tenant_id, role_code)`

## `users`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `email` | `character varying(254)` | no |  |  |
| `password_hash` | `character varying(255)` | no |  |  |
| `display_name` | `character varying(180)` | no |  |  |
| `is_active` | `boolean` | no |  | `true` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `users_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- PRIMARY KEY `users_pkey`: `PRIMARY KEY (id)`
- UNIQUE `users_tenant_id_email_unique`: `UNIQUE (tenant_id, email)`
- UNIQUE `users_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `users_pkey`: `CREATE UNIQUE INDEX users_pkey ON public.users USING btree (id)`
- `users_tenant_id_email_unique`: `CREATE UNIQUE INDEX users_tenant_id_email_unique ON public.users USING btree (tenant_id, email)`
- `users_tenant_id_id_unique`: `CREATE UNIQUE INDEX users_tenant_id_id_unique ON public.users USING btree (tenant_id, id)`
- `users_tenant_id_is_active_index`: `CREATE INDEX users_tenant_id_is_active_index ON public.users USING btree (tenant_id, is_active)`

## `warehouse_locations`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `warehouse_id` | `uuid` | no |  |  |
| `code` | `character varying(80)` | no |  |  |
| `name` | `character varying(180)` | no |  |  |
| `is_active` | `boolean` | no |  | `true` |
| `is_virtual` | `boolean` | no |  | `false` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `warehouse_locations_tenant_id_warehouse_id_foreign`: `FOREIGN KEY (tenant_id, warehouse_id) REFERENCES warehouses(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `warehouse_locations_pkey`: `PRIMARY KEY (id)`
- UNIQUE `warehouse_locations_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `warehouse_locations_tenant_warehouse_code_unique`: `UNIQUE (tenant_id, warehouse_id, code)`
- UNIQUE `warehouse_locations_tenant_warehouse_id_unique`: `UNIQUE (tenant_id, warehouse_id, id)`

Indexes:
- `warehouse_locations_pkey`: `CREATE UNIQUE INDEX warehouse_locations_pkey ON public.warehouse_locations USING btree (id)`
- `warehouse_locations_tenant_id_id_unique`: `CREATE UNIQUE INDEX warehouse_locations_tenant_id_id_unique ON public.warehouse_locations USING btree (tenant_id, id)`
- `warehouse_locations_tenant_warehouse_active_code_idx`: `CREATE INDEX warehouse_locations_tenant_warehouse_active_code_idx ON public.warehouse_locations USING btree (tenant_id, warehouse_id, is_active, code)`
- `warehouse_locations_tenant_warehouse_code_unique`: `CREATE UNIQUE INDEX warehouse_locations_tenant_warehouse_code_unique ON public.warehouse_locations USING btree (tenant_id, warehouse_id, code)`
- `warehouse_locations_tenant_warehouse_id_unique`: `CREATE UNIQUE INDEX warehouse_locations_tenant_warehouse_id_unique ON public.warehouse_locations USING btree (tenant_id, warehouse_id, id)`

## `warehouses`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `code` | `character varying(80)` | no |  |  |
| `name` | `character varying(180)` | no |  |  |
| `is_active` | `boolean` | no |  | `true` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `warehouses_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- PRIMARY KEY `warehouses_pkey`: `PRIMARY KEY (id)`
- UNIQUE `warehouses_tenant_code_unique`: `UNIQUE (tenant_id, code)`
- UNIQUE `warehouses_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `warehouses_pkey`: `CREATE UNIQUE INDEX warehouses_pkey ON public.warehouses USING btree (id)`
- `warehouses_tenant_active_code_idx`: `CREATE INDEX warehouses_tenant_active_code_idx ON public.warehouses USING btree (tenant_id, is_active, code)`
- `warehouses_tenant_code_unique`: `CREATE UNIQUE INDEX warehouses_tenant_code_unique ON public.warehouses USING btree (tenant_id, code)`
- `warehouses_tenant_id_id_unique`: `CREATE UNIQUE INDEX warehouses_tenant_id_id_unique ON public.warehouses USING btree (tenant_id, id)`

## `workflow_actions`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `instance_id` | `uuid` | no |  |  |
| `definition_id` | `uuid` | no |  |  |
| `from_state` | `character varying(40)` | no |  |  |
| `to_state` | `character varying(40)` | no |  |  |
| `actor_user_id` | `uuid` | yes |  |  |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `reason` | `text` | no |  |  |
| `metadata` | `jsonb` | no |  | `'{}'::jsonb` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `workflow_actions_tenant_id_actor_user_id_foreign`: `FOREIGN KEY (tenant_id, actor_user_id) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `workflow_actions_tenant_id_definition_id_from_state_to_state_fo`: `FOREIGN KEY (tenant_id, definition_id, from_state, to_state) REFERENCES workflow_transitions(tenant_id, definition_id, from_state, to_state) ON DELETE RESTRICT`
- FOREIGN KEY `workflow_actions_tenant_id_instance_id_definition_id_foreign`: `FOREIGN KEY (tenant_id, instance_id, definition_id) REFERENCES workflow_instances(tenant_id, id, definition_id) ON DELETE RESTRICT`
- PRIMARY KEY `workflow_actions_pkey`: `PRIMARY KEY (id)`
- UNIQUE `workflow_actions_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `workflow_actions_tenant_instance_idempotency_unique`: `UNIQUE (tenant_id, instance_id, idempotency_key)`

Indexes:
- `workflow_actions_pkey`: `CREATE UNIQUE INDEX workflow_actions_pkey ON public.workflow_actions USING btree (id)`
- `workflow_actions_tenant_id_id_unique`: `CREATE UNIQUE INDEX workflow_actions_tenant_id_id_unique ON public.workflow_actions USING btree (tenant_id, id)`
- `workflow_actions_tenant_instance_idempotency_unique`: `CREATE UNIQUE INDEX workflow_actions_tenant_instance_idempotency_unique ON public.workflow_actions USING btree (tenant_id, instance_id, idempotency_key)`

## `workflow_assignments`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `instance_id` | `uuid` | no |  |  |
| `instance_version` | `integer` | no |  |  |
| `state` | `character varying(40)` | no |  |  |
| `assignee_user_id` | `uuid` | no |  |  |
| `actor_user_id` | `uuid` | no |  |  |
| `event_type` | `character varying(12)` | no |  |  |
| `replaces_assignment_id` | `uuid` | yes |  |  |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `reason` | `text` | no |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `deadline_at` | `timestamp with time zone` | yes |  |  |
| `deadline_specified` | `boolean` | no |  | `false` |

Constraints:
- CHECK `workflow_assignments_delegation_has_parent`: `CHECK (event_type::text <> 'delegated'::text OR replaces_assignment_id IS NOT NULL)`
- CHECK `workflow_assignments_event_type_valid`: `CHECK (event_type::text = ANY (ARRAY['assigned'::character varying, 'delegated'::character varying]::text[]))`
- CHECK `workflow_assignments_version_positive`: `CHECK (instance_version > 0)`
- FOREIGN KEY `workflow_assignments_tenant_id_actor_user_id_foreign`: `FOREIGN KEY (tenant_id, actor_user_id) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `workflow_assignments_tenant_id_assignee_user_id_foreign`: `FOREIGN KEY (tenant_id, assignee_user_id) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `workflow_assignments_tenant_id_instance_id_foreign`: `FOREIGN KEY (tenant_id, instance_id) REFERENCES workflow_instances(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `workflow_assignments_tenant_id_instance_id_instance_version_sta`: `FOREIGN KEY (tenant_id, instance_id, instance_version, state, replaces_assignment_id) REFERENCES workflow_assignments(tenant_id, instance_id, instance_version, state, id) ON DELETE RESTRICT`
- PRIMARY KEY `workflow_assignments_pkey`: `PRIMARY KEY (id)`
- UNIQUE `workflow_assignments_parent_scope_unique`: `UNIQUE (tenant_id, instance_id, instance_version, state, id)`
- UNIQUE `workflow_assignments_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `workflow_assignments_tenant_instance_id_unique`: `UNIQUE (tenant_id, instance_id, id)`
- UNIQUE `workflow_assignments_tenant_instance_idempotency_unique`: `UNIQUE (tenant_id, instance_id, idempotency_key)`

Indexes:
- `workflow_assignments_current_idx`: `CREATE INDEX workflow_assignments_current_idx ON public.workflow_assignments USING btree (tenant_id, instance_id, instance_version, state, created_at)`
- `workflow_assignments_deadline_idx`: `CREATE INDEX workflow_assignments_deadline_idx ON public.workflow_assignments USING btree (tenant_id, deadline_at, instance_id, instance_version, state) WHERE (deadline_at IS NOT NULL)`
- `workflow_assignments_parent_scope_unique`: `CREATE UNIQUE INDEX workflow_assignments_parent_scope_unique ON public.workflow_assignments USING btree (tenant_id, instance_id, instance_version, state, id)`
- `workflow_assignments_pkey`: `CREATE UNIQUE INDEX workflow_assignments_pkey ON public.workflow_assignments USING btree (id)`
- `workflow_assignments_root_unique`: `CREATE UNIQUE INDEX workflow_assignments_root_unique ON public.workflow_assignments USING btree (tenant_id, instance_id, instance_version, state) WHERE (replaces_assignment_id IS NULL)`
- `workflow_assignments_successor_unique`: `CREATE UNIQUE INDEX workflow_assignments_successor_unique ON public.workflow_assignments USING btree (tenant_id, instance_id, instance_version, state, replaces_assignment_id) WHERE (replaces_assignment_id IS NOT NULL)`
- `workflow_assignments_tenant_id_id_unique`: `CREATE UNIQUE INDEX workflow_assignments_tenant_id_id_unique ON public.workflow_assignments USING btree (tenant_id, id)`
- `workflow_assignments_tenant_instance_id_unique`: `CREATE UNIQUE INDEX workflow_assignments_tenant_instance_id_unique ON public.workflow_assignments USING btree (tenant_id, instance_id, id)`
- `workflow_assignments_tenant_instance_idempotency_unique`: `CREATE UNIQUE INDEX workflow_assignments_tenant_instance_idempotency_unique ON public.workflow_assignments USING btree (tenant_id, instance_id, idempotency_key)`

## `workflow_definitions`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `code` | `character varying(80)` | no |  |  |
| `name` | `character varying(180)` | no |  |  |
| `subject_type` | `character varying(80)` | no |  |  |
| `initial_state` | `character varying(40)` | no |  |  |
| `created_by` | `uuid` | yes |  |  |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `workflow_definitions_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `workflow_definitions_tenant_id_foreign`: `FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT`
- PRIMARY KEY `workflow_definitions_pkey`: `PRIMARY KEY (id)`
- UNIQUE `workflow_definitions_tenant_code_unique`: `UNIQUE (tenant_id, code)`
- UNIQUE `workflow_definitions_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `workflow_definitions_pkey`: `CREATE UNIQUE INDEX workflow_definitions_pkey ON public.workflow_definitions USING btree (id)`
- `workflow_definitions_tenant_code_unique`: `CREATE UNIQUE INDEX workflow_definitions_tenant_code_unique ON public.workflow_definitions USING btree (tenant_id, code)`
- `workflow_definitions_tenant_id_id_unique`: `CREATE UNIQUE INDEX workflow_definitions_tenant_id_id_unique ON public.workflow_definitions USING btree (tenant_id, id)`

## `workflow_instances`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `definition_id` | `uuid` | no |  |  |
| `subject_type` | `character varying(80)` | no |  |  |
| `subject_id` | `uuid` | no |  |  |
| `state` | `character varying(40)` | no |  |  |
| `idempotency_key` | `character varying(128)` | no |  |  |
| `metadata` | `jsonb` | no |  | `'{}'::jsonb` |
| `created_by` | `uuid` | yes |  |  |
| `version` | `integer` | no |  | `1` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- FOREIGN KEY `workflow_instances_tenant_id_created_by_foreign`: `FOREIGN KEY (tenant_id, created_by) REFERENCES users(tenant_id, id) ON DELETE RESTRICT`
- FOREIGN KEY `workflow_instances_tenant_id_definition_id_foreign`: `FOREIGN KEY (tenant_id, definition_id) REFERENCES workflow_definitions(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `workflow_instances_pkey`: `PRIMARY KEY (id)`
- UNIQUE `workflow_instances_tenant_definition_id_unique`: `UNIQUE (tenant_id, definition_id, id)`
- UNIQUE `workflow_instances_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`
- UNIQUE `workflow_instances_tenant_idempotency_unique`: `UNIQUE (tenant_id, idempotency_key)`
- UNIQUE `workflow_instances_tenant_subject_unique`: `UNIQUE (tenant_id, definition_id, subject_type, subject_id)`

Indexes:
- `workflow_instances_pkey`: `CREATE UNIQUE INDEX workflow_instances_pkey ON public.workflow_instances USING btree (id)`
- `workflow_instances_tenant_definition_id_unique`: `CREATE UNIQUE INDEX workflow_instances_tenant_definition_id_unique ON public.workflow_instances USING btree (tenant_id, definition_id, id)`
- `workflow_instances_tenant_id_id_unique`: `CREATE UNIQUE INDEX workflow_instances_tenant_id_id_unique ON public.workflow_instances USING btree (tenant_id, id)`
- `workflow_instances_tenant_idempotency_unique`: `CREATE UNIQUE INDEX workflow_instances_tenant_idempotency_unique ON public.workflow_instances USING btree (tenant_id, idempotency_key)`
- `workflow_instances_tenant_subject_idx`: `CREATE INDEX workflow_instances_tenant_subject_idx ON public.workflow_instances USING btree (tenant_id, subject_type, subject_id)`
- `workflow_instances_tenant_subject_unique`: `CREATE UNIQUE INDEX workflow_instances_tenant_subject_unique ON public.workflow_instances USING btree (tenant_id, definition_id, subject_type, subject_id)`

## `workflow_transitions`

Owner: `sigasp_migrator` | Tenant scoped: yes | RLS: FORCED | Policies: 1

| Column | PostgreSQL type | Nullable | Key | Default |
|---|---|---|---|---|
| `id` | `uuid` | no | PK | `gen_random_uuid()` |
| `tenant_id` | `uuid` | no |  |  |
| `definition_id` | `uuid` | no |  |  |
| `from_state` | `character varying(40)` | no |  |  |
| `to_state` | `character varying(40)` | no |  |  |
| `required_permission` | `character varying(100)` | no |  |  |
| `requires_different_actor` | `boolean` | no |  | `true` |
| `created_at` | `timestamp with time zone` | no |  | `CURRENT_TIMESTAMP` |

Constraints:
- CHECK `workflow_transitions_states_differ`: `CHECK (from_state::text <> to_state::text)`
- FOREIGN KEY `workflow_transitions_required_permission_foreign`: `FOREIGN KEY (required_permission) REFERENCES permissions(code) ON DELETE RESTRICT`
- FOREIGN KEY `workflow_transitions_tenant_id_definition_id_foreign`: `FOREIGN KEY (tenant_id, definition_id) REFERENCES workflow_definitions(tenant_id, id) ON DELETE RESTRICT`
- PRIMARY KEY `workflow_transitions_pkey`: `PRIMARY KEY (id)`
- UNIQUE `workflow_transitions_tenant_edge_unique`: `UNIQUE (tenant_id, definition_id, from_state, to_state)`
- UNIQUE `workflow_transitions_tenant_id_id_unique`: `UNIQUE (tenant_id, id)`

Indexes:
- `workflow_transitions_pkey`: `CREATE UNIQUE INDEX workflow_transitions_pkey ON public.workflow_transitions USING btree (id)`
- `workflow_transitions_tenant_edge_unique`: `CREATE UNIQUE INDEX workflow_transitions_tenant_edge_unique ON public.workflow_transitions USING btree (tenant_id, definition_id, from_state, to_state)`
- `workflow_transitions_tenant_id_id_unique`: `CREATE UNIQUE INDEX workflow_transitions_tenant_id_id_unique ON public.workflow_transitions USING btree (tenant_id, id)`

