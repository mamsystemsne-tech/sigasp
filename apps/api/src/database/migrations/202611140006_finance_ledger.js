'use strict';

const PERMISSIONS = [
  ['finance:accounts:read', 'Consulter le plan comptable'],
  ['finance:accounts:create', 'Créer des comptes comptables'],
  ['finance:budgets:read', 'Consulter les budgets de charges'],
  ['finance:budgets:create', 'Créer des budgets de charges'],
  ['finance:journals:read', 'Consulter les journaux comptables'],
  ['finance:journals:create', 'Publier des écritures équilibrées'],
  ['finance:payments:read', 'Consulter les paiements comptabilisés'],
  ['finance:payments:create', 'Comptabiliser des paiements'],
  ['finance:payments:reverse', 'Annuler un paiement par contre-écriture'],
];

exports.up = async function up(knex) {
  await knex.schema.createTable('finance_accounts', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.string('code', 40).notNullable();
    table.string('name', 180).notNullable();
    table.string('account_type', 16).notNullable();
    table.boolean('is_active').notNullable().defaultTo(true);
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'finance_accounts_tenant_id_id_unique');
    table.unique(['tenant_id', 'code'], 'finance_accounts_tenant_code_unique');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check(
      "account_type IN ('asset', 'liability', 'equity', 'revenue', 'expense')",
      [],
      'finance_accounts_type_valid',
    );
    table.check("btrim(code) <> '' AND btrim(name) <> ''", [], 'finance_accounts_text_nonempty');
    table.index(['tenant_id', 'account_type', 'is_active'], 'finance_accounts_type_active_idx');
  });

  await knex.schema.createTable('finance_budgets', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.string('code', 40).notNullable();
    table.string('name', 180).notNullable();
    table.uuid('account_id').notNullable();
    table.date('period_start').notNullable();
    table.date('period_end').notNullable();
    table.decimal('amount', 18, 2).notNullable();
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'finance_budgets_tenant_id_id_unique');
    table.unique(['tenant_id', 'code'], 'finance_budgets_tenant_code_unique');
    table.foreign(['tenant_id', 'account_id'])
      .references(['tenant_id', 'id']).inTable('finance_accounts').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check('period_end >= period_start', [], 'finance_budgets_period_valid');
    table.check('amount > 0', [], 'finance_budgets_amount_positive');
    table.check("btrim(code) <> '' AND btrim(name) <> ''", [], 'finance_budgets_text_nonempty');
    table.index(
      ['tenant_id', 'account_id', 'period_start', 'period_end'],
      'finance_budgets_account_period_idx',
    );
  });

  await knex.schema.createTable('finance_journal_entries', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.date('transaction_date').notNullable();
    table.string('currency', 3).notNullable();
    table.text('description').notNullable();
    table.string('idempotency_key', 128).notNullable();
    table.string('status', 12).notNullable().defaultTo('draft');
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('posted_at', { useTz: true }).nullable();
    table.unique(['tenant_id', 'id'], 'finance_journal_entries_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'idempotency_key'],
      'finance_journal_entries_tenant_idempotency_unique',
    );
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check("currency ~ '^[A-Z]{3}$'", [], 'finance_journal_currency_valid');
    table.check("btrim(description) <> '' AND btrim(idempotency_key) <> ''", [], 'finance_journal_text_nonempty');
    table.check("status IN ('draft', 'posted')", [], 'finance_journal_status_valid');
    table.index(
      ['tenant_id', 'transaction_date', 'created_at'],
      'finance_journal_entries_tenant_date_idx',
    );
  });

  await knex.schema.createTable('finance_journal_lines', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('journal_entry_id').notNullable();
    table.uuid('account_id').notNullable();
    table.uuid('budget_id').nullable();
    table.integer('line_number').notNullable();
    table.decimal('debit', 18, 2).notNullable().defaultTo(0);
    table.decimal('credit', 18, 2).notNullable().defaultTo(0);
    table.text('description').notNullable().defaultTo('');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'finance_journal_lines_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'journal_entry_id', 'line_number'],
      'finance_journal_lines_entry_line_unique',
    );
    table.foreign(['tenant_id', 'journal_entry_id'])
      .references(['tenant_id', 'id']).inTable('finance_journal_entries').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'account_id'])
      .references(['tenant_id', 'id']).inTable('finance_accounts').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'budget_id'])
      .references(['tenant_id', 'id']).inTable('finance_budgets').onDelete('RESTRICT');
    table.check('line_number > 0', [], 'finance_journal_line_number_positive');
    table.check(
      '(debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0)',
      [],
      'finance_journal_line_one_side_positive',
    );
    table.index(
      ['tenant_id', 'account_id', 'journal_entry_id'],
      'finance_journal_lines_account_entry_idx',
    );
  });

  await knex.schema.createTable('finance_payments', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.string('direction', 8).notNullable();
    table.date('paid_on').notNullable();
    table.string('currency', 3).notNullable();
    table.decimal('amount', 18, 2).notNullable();
    table.text('description').notNullable();
    table.string('reference', 120).nullable();
    table.uuid('cash_account_id').notNullable();
    table.uuid('counter_account_id').notNullable();
    table.uuid('budget_id').nullable();
    table.uuid('journal_entry_id').notNullable();
    table.string('idempotency_key', 100).notNullable();
    table.string('status', 10).notNullable().defaultTo('posted');
    table.uuid('reversal_entry_id').nullable();
    table.string('reversal_idempotency_key', 64).nullable();
    table.text('reversal_reason').nullable();
    table.date('reversal_date').nullable();
    table.uuid('reversed_by').nullable();
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'finance_payments_tenant_id_id_unique');
    table.unique(['tenant_id', 'journal_entry_id'], 'finance_payments_tenant_journal_unique');
    table.unique(['tenant_id', 'idempotency_key'], 'finance_payments_tenant_idempotency_unique');
    table.unique(
      ['tenant_id', 'reversal_idempotency_key'],
      'finance_payments_tenant_reversal_idempotency_unique',
    );
    table.foreign(['tenant_id', 'cash_account_id'])
      .references(['tenant_id', 'id']).inTable('finance_accounts').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'counter_account_id'])
      .references(['tenant_id', 'id']).inTable('finance_accounts').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'budget_id'])
      .references(['tenant_id', 'id']).inTable('finance_budgets').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'journal_entry_id'])
      .references(['tenant_id', 'id']).inTable('finance_journal_entries').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'reversal_entry_id'])
      .references(['tenant_id', 'id']).inTable('finance_journal_entries').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'reversed_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check("direction IN ('incoming', 'outgoing')", [], 'finance_payments_direction_valid');
    table.check("currency ~ '^[A-Z]{3}$'", [], 'finance_payments_currency_valid');
    table.check('amount > 0', [], 'finance_payments_amount_positive');
    table.check('cash_account_id <> counter_account_id', [], 'finance_payments_accounts_distinct');
    table.check("btrim(description) <> '' AND btrim(idempotency_key) <> ''", [], 'finance_payments_text_nonempty');
    table.check(
      "reference IS NULL OR btrim(reference) <> ''",
      [],
      'finance_payments_reference_nonempty',
    );
    table.check(
      "direction <> 'incoming' OR budget_id IS NULL",
      [],
      'finance_payments_incoming_without_budget',
    );
    table.check(
      "(status = 'posted' AND reversal_entry_id IS NULL AND reversal_idempotency_key IS NULL AND reversal_reason IS NULL AND reversal_date IS NULL AND reversed_by IS NULL) OR (status = 'reversed' AND reversal_entry_id IS NOT NULL AND reversal_idempotency_key IS NOT NULL AND btrim(reversal_reason) <> '' AND reversal_date IS NOT NULL AND reversed_by IS NOT NULL)",
      [],
      'finance_payments_reversal_state_valid',
    );
    table.index(['tenant_id', 'paid_on', 'created_at'], 'finance_payments_tenant_date_idx');
  });

  await knex('permissions').insert(PERMISSIONS.map(([code, description]) => ({
    code,
    description,
  })));
  await knex('roles').insert([
    {
      code: 'FINANCE_MANAGER',
      name: 'Gestionnaire Finance',
      description: 'Gère le plan comptable et publie des journaux',
    },
    {
      code: 'FINANCE_VIEWER',
      name: 'Lecteur Finance',
      description: 'Consulte les comptes et les journaux',
    },
  ]);
  await knex('role_permissions').insert([
    ...PERMISSIONS.map(([permission]) => ({
      role_code: 'ORG_ADMIN',
      permission_code: permission,
    })),
    ...PERMISSIONS.map(([permission]) => ({
      role_code: 'FINANCE_MANAGER',
      permission_code: permission,
    })),
    ...PERMISSIONS
      .filter(([permission]) => permission.endsWith(':read'))
      .map(([permission]) => ({
        role_code: 'FINANCE_VIEWER',
        permission_code: permission,
      })),
  ]);

  await knex.raw(`
    CREATE FUNCTION guard_finance_account() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'finance accounts are immutable'
        USING ERRCODE = '55000';
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER finance_accounts_immutable
    BEFORE UPDATE OR DELETE ON finance_accounts
    FOR EACH ROW EXECUTE FUNCTION guard_finance_account();
  `);
  await knex.raw(`
    CREATE FUNCTION guard_finance_budget() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      account_type text;
    BEGIN
      IF TG_OP <> 'INSERT' THEN
        RAISE EXCEPTION 'finance budgets are immutable'
          USING ERRCODE = '55000';
      END IF;
      SELECT a.account_type INTO account_type
        FROM finance_accounts a
        WHERE a.tenant_id = NEW.tenant_id AND a.id = NEW.account_id
        FOR UPDATE;
      IF account_type IS DISTINCT FROM 'expense' THEN
        RAISE EXCEPTION 'finance budgets require an expense account'
          USING ERRCODE = '23514';
      END IF;
      IF EXISTS (
        SELECT 1
          FROM finance_budgets b
          WHERE b.tenant_id = NEW.tenant_id
            AND b.account_id = NEW.account_id
            AND NEW.period_start <= b.period_end
            AND NEW.period_end >= b.period_start
      ) THEN
        RAISE EXCEPTION 'finance budget periods cannot overlap for an account'
          USING ERRCODE = '23P01';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER finance_budgets_guard
    BEFORE INSERT OR UPDATE OR DELETE ON finance_budgets
    FOR EACH ROW EXECUTE FUNCTION guard_finance_budget();
  `);
  await knex.raw(`
    CREATE FUNCTION guard_finance_journal_entry() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      debit_total numeric(24, 2);
      credit_total numeric(24, 2);
      line_count integer;
      budget_row record;
      posted_actual numeric(24, 2);
      current_actual numeric(24, 2);
    BEGIN
      IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'finance journal entries cannot be deleted'
          USING ERRCODE = '55000';
      END IF;
      IF TG_OP = 'INSERT' THEN
        IF NEW.status <> 'draft' OR NEW.posted_at IS NOT NULL THEN
          RAISE EXCEPTION 'journal entries must be created as drafts'
            USING ERRCODE = '55000';
        END IF;
        RETURN NEW;
      END IF;
      IF OLD.status <> 'draft'
        OR NEW.status <> 'posted'
        OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
        OR NEW.id IS DISTINCT FROM OLD.id
        OR NEW.transaction_date IS DISTINCT FROM OLD.transaction_date
        OR NEW.currency IS DISTINCT FROM OLD.currency
        OR NEW.description IS DISTINCT FROM OLD.description
        OR NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key
        OR NEW.created_by IS DISTINCT FROM OLD.created_by
        OR NEW.created_at IS DISTINCT FROM OLD.created_at
        OR NEW.posted_at IS NULL THEN
        RAISE EXCEPTION 'invalid finance journal entry mutation'
          USING ERRCODE = '55000';
      END IF;
      SELECT COALESCE(SUM(debit), 0), COALESCE(SUM(credit), 0), COUNT(*)
        INTO debit_total, credit_total, line_count
        FROM finance_journal_lines
        WHERE tenant_id = NEW.tenant_id AND journal_entry_id = NEW.id;
      IF line_count < 2 OR debit_total <= 0 OR debit_total <> credit_total THEN
        RAISE EXCEPTION 'finance journal entry must balance before posting'
          USING ERRCODE = '23514';
      END IF;
      FOR budget_row IN
        SELECT id, amount
          FROM finance_budgets
          WHERE tenant_id = NEW.tenant_id
            AND id IN (
              SELECT budget_id
                FROM finance_journal_lines
                WHERE tenant_id = NEW.tenant_id
                  AND journal_entry_id = NEW.id
                  AND budget_id IS NOT NULL
            )
          ORDER BY id
          FOR UPDATE
      LOOP
        SELECT COALESCE(SUM(jl.debit - jl.credit), 0)
          INTO posted_actual
          FROM finance_journal_lines jl
          JOIN finance_journal_entries je
            ON je.tenant_id = jl.tenant_id AND je.id = jl.journal_entry_id
          WHERE jl.tenant_id = NEW.tenant_id
            AND jl.budget_id = budget_row.id
            AND je.status = 'posted';
        SELECT COALESCE(SUM(debit - credit), 0)
          INTO current_actual
          FROM finance_journal_lines
          WHERE tenant_id = NEW.tenant_id
            AND journal_entry_id = NEW.id
            AND budget_id = budget_row.id;
        IF posted_actual + current_actual > budget_row.amount THEN
          RAISE EXCEPTION 'finance budget limit exceeded'
            USING ERRCODE = '23514';
        END IF;
      END LOOP;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER finance_journal_entries_state_guard
    BEFORE INSERT OR UPDATE OR DELETE ON finance_journal_entries
    FOR EACH ROW EXECUTE FUNCTION guard_finance_journal_entry();
  `);
  await knex.raw(`
    CREATE FUNCTION require_finance_journal_entry_posted() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      final_status text;
    BEGIN
      SELECT status INTO final_status
        FROM finance_journal_entries
        WHERE tenant_id = NEW.tenant_id AND id = NEW.id;
      IF final_status IS DISTINCT FROM 'posted' THEN
        RAISE EXCEPTION 'finance journal entries must be posted before commit'
          USING ERRCODE = '23514';
      END IF;
      RETURN NULL;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE CONSTRAINT TRIGGER finance_journal_entries_posted_on_commit
    AFTER INSERT OR UPDATE ON finance_journal_entries
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION require_finance_journal_entry_posted();
  `);

  await knex.raw(`
    CREATE FUNCTION guard_finance_journal_line() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      entry_status text;
      account_active boolean;
      entry_date date;
      budget_account_id uuid;
      budget_period_start date;
      budget_period_end date;
    BEGIN
      IF TG_OP <> 'INSERT' THEN
        RAISE EXCEPTION 'finance journal lines are immutable'
          USING ERRCODE = '55000';
      END IF;
      SELECT status INTO entry_status
        FROM finance_journal_entries
        WHERE tenant_id = NEW.tenant_id AND id = NEW.journal_entry_id
        FOR SHARE;
      IF entry_status IS DISTINCT FROM 'draft' THEN
        RAISE EXCEPTION 'journal lines can only be added to a draft'
          USING ERRCODE = '55000';
      END IF;
      SELECT is_active INTO account_active
        FROM finance_accounts
        WHERE tenant_id = NEW.tenant_id AND id = NEW.account_id
        FOR SHARE;
      IF account_active IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'inactive or unknown finance account'
          USING ERRCODE = '23514';
      END IF;
      IF NEW.budget_id IS NOT NULL THEN
        SELECT transaction_date INTO entry_date
          FROM finance_journal_entries
          WHERE tenant_id = NEW.tenant_id AND id = NEW.journal_entry_id;
        SELECT b.account_id, b.period_start, b.period_end
          INTO budget_account_id, budget_period_start, budget_period_end
          FROM finance_budgets b
          JOIN finance_accounts a
            ON a.tenant_id = b.tenant_id AND a.id = b.account_id
          WHERE b.tenant_id = NEW.tenant_id
            AND b.id = NEW.budget_id
            AND a.account_type = 'expense';
        IF budget_account_id IS NULL
          OR budget_account_id IS DISTINCT FROM NEW.account_id
          OR (
            NEW.debit > 0
            AND (entry_date < budget_period_start OR entry_date > budget_period_end)
          ) THEN
          RAISE EXCEPTION 'budget line account or date is outside its budget'
            USING ERRCODE = '23514';
        END IF;
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER finance_journal_lines_guard
    BEFORE INSERT OR UPDATE OR DELETE ON finance_journal_lines
    FOR EACH ROW EXECUTE FUNCTION guard_finance_journal_line();
  `);
  await knex.raw(`
    CREATE FUNCTION guard_finance_payment() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      entry_date date;
      entry_currency text;
      entry_status text;
      line_count integer;
      reversal_date date;
      reversal_currency text;
      reversal_status text;
      mismatch_count integer;
      cash_account_type text;
      counter_account_type text;
    BEGIN
      IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'finance payments cannot be deleted'
          USING ERRCODE = '55000';
      END IF;
      IF TG_OP = 'INSERT' THEN
        IF NEW.status <> 'posted'
          OR NEW.reversal_entry_id IS NOT NULL
          OR NEW.reversal_idempotency_key IS NOT NULL
          OR NEW.reversal_reason IS NOT NULL
          OR NEW.reversal_date IS NOT NULL
          OR NEW.reversed_by IS NOT NULL THEN
          RAISE EXCEPTION 'new finance payments must be posted without reversal data'
            USING ERRCODE = '55000';
        END IF;
        SELECT transaction_date, currency, status
          INTO entry_date, entry_currency, entry_status
          FROM finance_journal_entries
          WHERE tenant_id = NEW.tenant_id AND id = NEW.journal_entry_id;
        IF entry_status IS DISTINCT FROM 'posted'
          OR entry_date IS DISTINCT FROM NEW.paid_on
          OR entry_currency IS DISTINCT FROM NEW.currency THEN
          RAISE EXCEPTION 'payment journal entry date, currency, or state mismatch'
            USING ERRCODE = '23514';
        END IF;
        SELECT account_type INTO cash_account_type
          FROM finance_accounts
          WHERE tenant_id = NEW.tenant_id AND id = NEW.cash_account_id;
        SELECT account_type INTO counter_account_type
          FROM finance_accounts
          WHERE tenant_id = NEW.tenant_id AND id = NEW.counter_account_id;
        IF cash_account_type IS DISTINCT FROM 'asset'
          OR (
            NEW.direction = 'outgoing'
            AND counter_account_type NOT IN ('expense', 'liability')
          )
          OR (
            NEW.direction = 'incoming'
            AND counter_account_type NOT IN ('asset', 'revenue')
          ) THEN
          RAISE EXCEPTION 'payment account types do not match payment direction'
            USING ERRCODE = '23514';
        END IF;
        SELECT COUNT(*) INTO line_count
          FROM finance_journal_lines
          WHERE tenant_id = NEW.tenant_id AND journal_entry_id = NEW.journal_entry_id;
        IF line_count <> 2
          OR (
            NEW.direction = 'outgoing'
            AND (
              NOT EXISTS (
                SELECT 1 FROM finance_journal_lines
                WHERE tenant_id = NEW.tenant_id
                  AND journal_entry_id = NEW.journal_entry_id
                  AND account_id = NEW.counter_account_id
                  AND debit = NEW.amount AND credit = 0
                  AND budget_id IS NOT DISTINCT FROM NEW.budget_id
              )
              OR NOT EXISTS (
                SELECT 1 FROM finance_journal_lines
                WHERE tenant_id = NEW.tenant_id
                  AND journal_entry_id = NEW.journal_entry_id
                  AND account_id = NEW.cash_account_id
                  AND debit = 0 AND credit = NEW.amount
                  AND budget_id IS NULL
              )
            )
          )
          OR (
            NEW.direction = 'incoming'
            AND (
              NOT EXISTS (
                SELECT 1 FROM finance_journal_lines
                WHERE tenant_id = NEW.tenant_id
                  AND journal_entry_id = NEW.journal_entry_id
                  AND account_id = NEW.cash_account_id
                  AND debit = NEW.amount AND credit = 0
                  AND budget_id IS NULL
              )
              OR NOT EXISTS (
                SELECT 1 FROM finance_journal_lines
                WHERE tenant_id = NEW.tenant_id
                  AND journal_entry_id = NEW.journal_entry_id
                  AND account_id = NEW.counter_account_id
                  AND debit = 0 AND credit = NEW.amount
                  AND budget_id IS NULL
              )
            )
          ) THEN
          RAISE EXCEPTION 'payment does not match its journal lines'
            USING ERRCODE = '23514';
        END IF;
        RETURN NEW;
      END IF;
      IF OLD.status <> 'posted'
        OR NEW.status <> 'reversed'
        OR (NEW.tenant_id, NEW.id, NEW.direction, NEW.paid_on, NEW.currency,
            NEW.amount, NEW.description, NEW.reference, NEW.cash_account_id,
            NEW.counter_account_id, NEW.budget_id, NEW.journal_entry_id,
            NEW.idempotency_key, NEW.created_by, NEW.created_at)
          IS DISTINCT FROM
           (OLD.tenant_id, OLD.id, OLD.direction, OLD.paid_on, OLD.currency,
            OLD.amount, OLD.description, OLD.reference, OLD.cash_account_id,
            OLD.counter_account_id, OLD.budget_id, OLD.journal_entry_id,
            OLD.idempotency_key, OLD.created_by, OLD.created_at)
        OR NEW.reversal_entry_id IS NULL
        OR btrim(NEW.reversal_idempotency_key) = ''
        OR btrim(NEW.reversal_reason) = ''
        OR NEW.reversal_date IS NULL
        OR NEW.reversed_by IS NULL THEN
        RAISE EXCEPTION 'invalid finance payment mutation'
          USING ERRCODE = '55000';
      END IF;
      SELECT transaction_date, currency, status
        INTO reversal_date, reversal_currency, reversal_status
        FROM finance_journal_entries
        WHERE tenant_id = NEW.tenant_id AND id = NEW.reversal_entry_id;
      IF reversal_status IS DISTINCT FROM 'posted'
        OR reversal_date IS DISTINCT FROM NEW.reversal_date
        OR reversal_currency IS DISTINCT FROM NEW.currency THEN
        RAISE EXCEPTION 'payment reversal journal entry mismatch'
          USING ERRCODE = '23514';
      END IF;
      SELECT COUNT(*) INTO mismatch_count
        FROM (
          (
            SELECT account_id, debit, credit, budget_id
              FROM finance_journal_lines
              WHERE tenant_id = NEW.tenant_id AND journal_entry_id = NEW.journal_entry_id
            EXCEPT
            SELECT account_id, credit, debit, budget_id
              FROM finance_journal_lines
              WHERE tenant_id = NEW.tenant_id AND journal_entry_id = NEW.reversal_entry_id
          )
          UNION ALL
          (
            SELECT account_id, credit, debit, budget_id
              FROM finance_journal_lines
              WHERE tenant_id = NEW.tenant_id AND journal_entry_id = NEW.reversal_entry_id
            EXCEPT
            SELECT account_id, debit, credit, budget_id
              FROM finance_journal_lines
              WHERE tenant_id = NEW.tenant_id AND journal_entry_id = NEW.journal_entry_id
          )
        ) differences;
      IF mismatch_count <> 0 THEN
        RAISE EXCEPTION 'payment reversal must exactly reverse the original journal'
          USING ERRCODE = '23514';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER finance_payments_state_guard
    BEFORE INSERT OR UPDATE OR DELETE ON finance_payments
    FOR EACH ROW EXECUTE FUNCTION guard_finance_payment();
  `);

  for (const table of [
    'finance_accounts',
    'finance_budgets',
    'finance_journal_entries',
    'finance_journal_lines',
    'finance_payments',
  ]) {
    await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', [table]);
    await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', [table]);
    await knex.raw(
      "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
      [`${table}_tenant_isolation`, table],
    );
  }
};

exports.down = async function down(knex) {
  await knex.raw('DROP TRIGGER IF EXISTS finance_journal_lines_guard ON finance_journal_lines');
  await knex.raw('DROP TRIGGER IF EXISTS finance_payments_state_guard ON finance_payments');
  await knex.raw('DROP TRIGGER IF EXISTS finance_budgets_guard ON finance_budgets');
  await knex.raw('DROP TRIGGER IF EXISTS finance_journal_entries_posted_on_commit ON finance_journal_entries');
  await knex.raw('DROP TRIGGER IF EXISTS finance_journal_entries_state_guard ON finance_journal_entries');
  await knex.raw('DROP TRIGGER IF EXISTS finance_accounts_immutable ON finance_accounts');
  await knex.raw('DROP FUNCTION IF EXISTS guard_finance_payment()');
  await knex.raw('DROP FUNCTION IF EXISTS guard_finance_journal_line()');
  await knex.raw('DROP FUNCTION IF EXISTS require_finance_journal_entry_posted()');
  await knex.raw('DROP FUNCTION IF EXISTS guard_finance_journal_entry()');
  await knex.raw('DROP FUNCTION IF EXISTS guard_finance_budget()');
  await knex.raw('DROP FUNCTION IF EXISTS guard_finance_account()');
  await knex.schema.dropTableIfExists('finance_payments');
  await knex.schema.dropTableIfExists('finance_journal_lines');
  await knex.schema.dropTableIfExists('finance_journal_entries');
  await knex.schema.dropTableIfExists('finance_budgets');
  await knex.schema.dropTableIfExists('finance_accounts');
  await knex('role_permissions')
    .whereIn('permission_code', PERMISSIONS.map(([permission]) => permission))
    .del();
  await knex('roles').whereIn('code', ['FINANCE_MANAGER', 'FINANCE_VIEWER']).del();
  await knex('permissions')
    .whereIn('code', PERMISSIONS.map(([permission]) => permission))
    .del();
};
