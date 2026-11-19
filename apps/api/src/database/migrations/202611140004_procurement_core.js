const PERMISSIONS = [
  ['procurement:read', 'Consulter les demandes, fournisseurs et offres'],
  ['procurement:suppliers:create', 'Créer des fournisseurs'],
  ['procurement:requests:create', 'Créer des demandes d’achat'],
  ['procurement:quotes:create', 'Déposer des offres sur les demandes'],
  ['procurement:award', 'Attribuer une offre après approbation'],
];

const TABLES = [
  'procurement_suppliers',
  'purchase_requests',
  'purchase_request_lines',
  'procurement_quotes',
  'procurement_quote_lines',
];

exports.up = async function up(knex) {
  await knex.schema.createTable('procurement_suppliers', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.string('code', 80).notNullable();
    table.string('name', 180).notNullable();
    table.string('email', 254).nullable();
    table.string('phone', 40).nullable();
    table.string('registration_number', 100).nullable();
    table.boolean('is_active').notNullable().defaultTo(true);
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'procurement_suppliers_tenant_id_id_unique');
    table.unique(['tenant_id', 'code'], 'procurement_suppliers_tenant_code_unique');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check('length(trim(name)) > 0', [], 'procurement_suppliers_name_nonempty');
  });

  await knex.schema.createTable('purchase_requests', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.string('code', 80).notNullable();
    table.string('title', 180).notNullable();
    table.text('description').notNullable().defaultTo('');
    table.string('currency', 3).notNullable().defaultTo('EUR');
    table.date('required_by').nullable();
    table.string('status', 20).notNullable().defaultTo('open');
    table.string('idempotency_key', 128).notNullable();
    table.uuid('created_by').nullable();
    table.uuid('approval_instance_id').nullable();
    table.uuid('awarded_quote_id').nullable();
    table.string('award_idempotency_key', 128).nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'purchase_requests_tenant_id_id_unique');
    table.unique(['tenant_id', 'code'], 'purchase_requests_tenant_code_unique');
    table.unique(['tenant_id', 'idempotency_key'], 'purchase_requests_tenant_idempotency_unique');
    table.unique(['tenant_id', 'award_idempotency_key'], 'purchase_requests_tenant_award_idempotency_unique');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'approval_instance_id'])
      .references(['tenant_id', 'id']).inTable('workflow_instances').onDelete('RESTRICT');
    table.check("status IN ('open', 'awarded')", [], 'purchase_requests_status_valid');
    table.check("currency ~ '^[A-Z]{3}$'", [], 'purchase_requests_currency_valid');
    table.check(
      "(status = 'awarded') = (awarded_quote_id IS NOT NULL AND award_idempotency_key IS NOT NULL)",
      [],
      'purchase_requests_award_fields_valid',
    );
    table.index(['tenant_id', 'status', 'created_at'], 'purchase_requests_tenant_status_created_idx');
  });

  await knex.schema.createTable('purchase_request_lines', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('request_id').notNullable();
    table.integer('line_number').notNullable();
    table.uuid('product_id').nullable();
    table.text('description').notNullable();
    table.decimal('quantity', 18, 3).notNullable();
    table.string('unit', 40).notNullable();
    table.decimal('estimated_unit_price', 18, 4).nullable();
    table.jsonb('specifications').notNullable().defaultTo('{}');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'purchase_request_lines_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'request_id', 'id'],
      'purchase_request_lines_tenant_request_id_unique',
    );
    table.unique(
      ['tenant_id', 'request_id', 'line_number'],
      'purchase_request_lines_tenant_request_line_unique',
    );
    table.foreign(['tenant_id', 'request_id'])
      .references(['tenant_id', 'id']).inTable('purchase_requests').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'product_id'])
      .references(['tenant_id', 'id']).inTable('products').onDelete('RESTRICT');
    table.check('line_number > 0', [], 'purchase_request_lines_number_positive');
    table.check('quantity > 0', [], 'purchase_request_lines_quantity_positive');
    table.check(
      'estimated_unit_price IS NULL OR estimated_unit_price >= 0',
      [],
      'purchase_request_lines_estimate_nonnegative',
    );
    table.check('length(trim(description)) > 0', [], 'purchase_request_lines_description_nonempty');
    table.index(['tenant_id', 'request_id', 'line_number'], 'purchase_request_lines_tenant_request_idx');
  });

  await knex.schema.createTable('procurement_quotes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('request_id').notNullable();
    table.uuid('supplier_id').notNullable();
    table.string('quote_reference', 100).notNullable();
    table.string('currency', 3).notNullable();
    table.integer('delivery_days').notNullable();
    table.string('status', 20).notNullable().defaultTo('submitted');
    table.string('idempotency_key', 128).notNullable();
    table.uuid('created_by').nullable();
    table.timestamp('awarded_at', { useTz: true }).nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'procurement_quotes_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'request_id', 'id'],
      'procurement_quotes_tenant_request_id_unique',
    );
    table.unique(
      ['tenant_id', 'request_id', 'supplier_id'],
      'procurement_quotes_tenant_request_supplier_unique',
    );
    table.unique(['tenant_id', 'idempotency_key'], 'procurement_quotes_tenant_idempotency_unique');
    table.unique(
      ['tenant_id', 'supplier_id', 'quote_reference'],
      'procurement_quotes_tenant_supplier_reference_unique',
    );
    table.foreign(['tenant_id', 'request_id'])
      .references(['tenant_id', 'id']).inTable('purchase_requests').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'supplier_id'])
      .references(['tenant_id', 'id']).inTable('procurement_suppliers').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check("currency ~ '^[A-Z]{3}$'", [], 'procurement_quotes_currency_valid');
    table.check('delivery_days >= 0', [], 'procurement_quotes_delivery_days_nonnegative');
    table.check(
      "status IN ('submitted', 'awarded', 'rejected')",
      [],
      'procurement_quotes_status_valid',
    );
    table.check(
      "(status = 'awarded') = (awarded_at IS NOT NULL)",
      [],
      'procurement_quotes_awarded_at_valid',
    );
    table.index(['tenant_id', 'request_id', 'status'], 'procurement_quotes_tenant_request_status_idx');
  });

  await knex.schema.alterTable('purchase_requests', (table) => {
    table.foreign(['tenant_id', 'id', 'awarded_quote_id'])
      .references(['tenant_id', 'request_id', 'id'])
      .inTable('procurement_quotes')
      .onDelete('RESTRICT');
  });

  await knex.schema.createTable('procurement_quote_lines', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('request_id').notNullable();
    table.uuid('quote_id').notNullable();
    table.uuid('request_line_id').notNullable();
    table.decimal('unit_price', 18, 4).notNullable();
    table.text('notes').notNullable().defaultTo('');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'procurement_quote_lines_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'quote_id', 'request_line_id'],
      'procurement_quote_lines_tenant_quote_line_unique',
    );
    table.foreign(['tenant_id', 'request_id', 'quote_id'])
      .references(['tenant_id', 'request_id', 'id'])
      .inTable('procurement_quotes')
      .onDelete('RESTRICT');
    table.foreign(['tenant_id', 'request_id', 'request_line_id'])
      .references(['tenant_id', 'request_id', 'id'])
      .inTable('purchase_request_lines')
      .onDelete('RESTRICT');
    table.check('unit_price >= 0', [], 'procurement_quote_lines_price_nonnegative');
  });

  await knex('permissions').insert(PERMISSIONS.map(([code, description]) => ({
    code,
    description,
  })));
  await knex('roles').insert({
    code: 'PROCUREMENT_MANAGER',
    name: 'Gestionnaire des achats',
    description: 'Gère les fournisseurs, demandes et offres d’achat',
  });
  await knex('role_permissions').insert([
    ...PERMISSIONS.map(([permission]) => ({
      role_code: 'ORG_ADMIN',
      permission_code: permission,
    })),
    ...PERMISSIONS.map(([permission]) => ({
      role_code: 'PROCUREMENT_MANAGER',
      permission_code: permission,
    })),
    ...['workflow:read', 'workflow:transition', 'workflow:approve'].map((permission) => ({
      role_code: 'PROCUREMENT_MANAGER',
      permission_code: permission,
    })),
  ]);

  await knex.raw(`
    CREATE FUNCTION enforce_purchase_request_update() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      approval_state text;
    BEGIN
      IF (NEW.tenant_id, NEW.id, NEW.code, NEW.title, NEW.description, NEW.currency,
          NEW.required_by, NEW.idempotency_key, NEW.created_by, NEW.created_at)
        IS DISTINCT FROM
         (OLD.tenant_id, OLD.id, OLD.code, OLD.title, OLD.description, OLD.currency,
          OLD.required_by, OLD.idempotency_key, OLD.created_by, OLD.created_at) THEN
        RAISE EXCEPTION 'purchase request details are immutable'
          USING ERRCODE = '55000';
      END IF;
      IF OLD.approval_instance_id IS NOT NULL
        AND NEW.approval_instance_id IS DISTINCT FROM OLD.approval_instance_id THEN
        RAISE EXCEPTION 'purchase request approval link is immutable'
          USING ERRCODE = '55000';
      END IF;
      IF NEW.status IS DISTINCT FROM OLD.status
        AND NOT (OLD.status = 'open' AND NEW.status = 'awarded') THEN
        RAISE EXCEPTION 'invalid purchase request state transition'
          USING ERRCODE = '55000';
      END IF;
      IF OLD.status = 'open' AND NEW.status = 'awarded' THEN
        IF NEW.approval_instance_id IS NOT NULL THEN
          SELECT state INTO approval_state
            FROM workflow_instances
            WHERE tenant_id = NEW.tenant_id AND id = NEW.approval_instance_id
            FOR UPDATE;
          IF approval_state IS DISTINCT FROM 'approved' THEN
            RAISE EXCEPTION 'purchase request approval required'
              USING ERRCODE = '55000';
          END IF;
        END IF;
        IF NOT EXISTS (
          SELECT 1
            FROM procurement_quotes
            WHERE tenant_id = NEW.tenant_id
              AND request_id = NEW.id
              AND id = NEW.awarded_quote_id
              AND status = 'submitted'
        ) THEN
          RAISE EXCEPTION 'purchase request award requires a submitted quote'
            USING ERRCODE = '55000';
        END IF;
      END IF;
      IF OLD.status = 'awarded'
        AND (NEW.awarded_quote_id, NEW.award_idempotency_key)
          IS DISTINCT FROM (OLD.awarded_quote_id, OLD.award_idempotency_key) THEN
        RAISE EXCEPTION 'purchase request award is immutable'
          USING ERRCODE = '55000';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER purchase_requests_state_guard
    BEFORE UPDATE OR DELETE ON purchase_requests
    FOR EACH ROW EXECUTE FUNCTION enforce_purchase_request_update();
  `);
  await knex.raw(`
    CREATE FUNCTION enforce_procurement_quote_update() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF TG_OP = 'DELETE'
        OR (NEW.tenant_id, NEW.id, NEW.request_id, NEW.supplier_id,
            NEW.quote_reference, NEW.currency, NEW.delivery_days,
            NEW.idempotency_key, NEW.created_by, NEW.created_at)
          IS DISTINCT FROM
           (OLD.tenant_id, OLD.id, OLD.request_id, OLD.supplier_id,
            OLD.quote_reference, OLD.currency, OLD.delivery_days,
            OLD.idempotency_key, OLD.created_by, OLD.created_at) THEN
        RAISE EXCEPTION 'procurement quote terms are immutable'
          USING ERRCODE = '55000';
      END IF;
      IF NEW.status IS DISTINCT FROM OLD.status
        AND NOT (OLD.status = 'submitted' AND NEW.status IN ('awarded', 'rejected')) THEN
        RAISE EXCEPTION 'invalid procurement quote state transition'
          USING ERRCODE = '55000';
      END IF;
      IF (NEW.status = 'awarded') IS DISTINCT FROM (NEW.awarded_at IS NOT NULL) THEN
        RAISE EXCEPTION 'invalid procurement quote award timestamp'
          USING ERRCODE = '55000';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER procurement_quotes_state_guard
    BEFORE UPDATE OR DELETE ON procurement_quotes
    FOR EACH ROW EXECUTE FUNCTION enforce_procurement_quote_update();
  `);
  await knex.raw(`
    CREATE FUNCTION reject_procurement_line_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'procurement lines are immutable'
        USING ERRCODE = '55000';
    END;
    $$;
  `);
  for (const table of ['purchase_request_lines', 'procurement_quote_lines']) {
    await knex.raw(
      'CREATE TRIGGER ?? BEFORE UPDATE OR DELETE ON ?? FOR EACH ROW EXECUTE FUNCTION reject_procurement_line_mutation()',
      [`${table}_append_only`, table],
    );
  }

  for (const table of TABLES) {
    await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', [table]);
    await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', [table]);
    await knex.raw(
      "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
      [`${table}_tenant_isolation`, table],
    );
  }
};

exports.down = async function down(knex) {
  for (const table of ['purchase_request_lines', 'procurement_quote_lines']) {
    await knex.raw('DROP TRIGGER IF EXISTS ?? ON ??', [`${table}_append_only`, table]);
  }
  await knex.raw('DROP TRIGGER IF EXISTS procurement_quotes_state_guard ON procurement_quotes');
  await knex.raw('DROP TRIGGER IF EXISTS purchase_requests_state_guard ON purchase_requests');
  await knex.raw('DROP FUNCTION IF EXISTS reject_procurement_line_mutation()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_procurement_quote_update()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_purchase_request_update()');

  await knex.schema.dropTableIfExists('procurement_quote_lines');
  await knex.schema.alterTable('purchase_requests', (table) => {
    table.dropForeign(['tenant_id', 'id', 'awarded_quote_id']);
  });
  await knex.schema.dropTableIfExists('procurement_quotes');
  await knex.schema.dropTableIfExists('purchase_request_lines');
  await knex.schema.dropTableIfExists('purchase_requests');
  await knex.schema.dropTableIfExists('procurement_suppliers');

  await knex('role_permissions')
    .whereIn('permission_code', PERMISSIONS.map(([permission]) => permission))
    .del();
  await knex('permissions')
    .whereIn('code', PERMISSIONS.map(([permission]) => permission))
    .del();
  const tenants = await knex('tenants').select('id');
  for (const tenant of tenants) {
    await knex.raw("select set_config('app.tenant_id', ?, true)", [tenant.id]);
    await knex('user_roles')
      .where({ tenant_id: tenant.id, role_code: 'PROCUREMENT_MANAGER' })
      .del();
  }
  await knex('roles').where({ code: 'PROCUREMENT_MANAGER' }).del();
};
