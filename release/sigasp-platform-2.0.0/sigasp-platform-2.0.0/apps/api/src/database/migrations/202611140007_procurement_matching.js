'use strict';

const PERMISSIONS = [
  ['procurement:orders:read', 'Consulter les commandes fournisseur'],
  ['procurement:receipts:read', 'Consulter les réceptions fournisseur'],
  ['procurement:receipts:create', 'Enregistrer des réceptions fournisseur'],
  ['procurement:invoices:read', 'Consulter les factures fournisseur'],
  ['procurement:invoices:create', 'Enregistrer et rapprocher les factures fournisseur'],
  ['procurement:invoices:exceptions:accept', 'Accepter un écart de rapprochement approuvé'],
];

const TABLES = [
  'purchase_orders',
  'purchase_order_lines',
  'purchase_receipts',
  'purchase_receipt_lines',
  'supplier_invoices',
  'supplier_invoice_lines',
];

exports.up = async function up(knex) {
  await knex.schema.createTable('purchase_orders', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('request_id').notNullable();
    table.uuid('quote_id').notNullable();
    table.uuid('supplier_id').notNullable();
    table.string('order_number', 80).notNullable();
    table.string('currency', 3).notNullable();
    table.decimal('total_amount', 18, 2).notNullable();
    table.string('idempotency_key', 128).notNullable();
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'purchase_orders_tenant_id_id_unique');
    table.unique(['tenant_id', 'request_id'], 'purchase_orders_tenant_request_unique');
    table.unique(['tenant_id', 'quote_id'], 'purchase_orders_tenant_quote_unique');
    table.unique(['tenant_id', 'order_number'], 'purchase_orders_tenant_number_unique');
    table.unique(['tenant_id', 'idempotency_key'], 'purchase_orders_tenant_idempotency_unique');
    table.foreign(['tenant_id', 'request_id', 'quote_id'])
      .references(['tenant_id', 'request_id', 'id'])
      .inTable('procurement_quotes').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'supplier_id'])
      .references(['tenant_id', 'id']).inTable('procurement_suppliers').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check("currency ~ '^[A-Z]{3}$'", [], 'purchase_orders_currency_valid');
    table.check('total_amount >= 0', [], 'purchase_orders_amount_nonnegative');
  });

  await knex.schema.createTable('purchase_order_lines', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('purchase_order_id').notNullable();
    table.uuid('request_line_id').notNullable();
    table.uuid('product_id').nullable();
    table.integer('line_number').notNullable();
    table.text('description').notNullable();
    table.decimal('quantity', 18, 3).notNullable();
    table.string('unit', 40).notNullable();
    table.decimal('unit_price', 18, 4).notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'purchase_order_lines_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'purchase_order_id', 'id'],
      'purchase_order_lines_tenant_order_id_unique',
    );
    table.unique(
      ['tenant_id', 'purchase_order_id', 'request_line_id'],
      'purchase_order_lines_tenant_order_request_line_unique',
    );
    table.unique(
      ['tenant_id', 'purchase_order_id', 'line_number'],
      'purchase_order_lines_tenant_order_line_number_unique',
    );
    table.foreign(['tenant_id', 'purchase_order_id'])
      .references(['tenant_id', 'id']).inTable('purchase_orders').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'request_line_id'])
      .references(['tenant_id', 'id']).inTable('purchase_request_lines').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'product_id'])
      .references(['tenant_id', 'id']).inTable('products').onDelete('RESTRICT');
    table.check('line_number > 0', [], 'purchase_order_lines_number_positive');
    table.check('quantity > 0', [], 'purchase_order_lines_quantity_positive');
    table.check('unit_price >= 0', [], 'purchase_order_lines_price_nonnegative');
  });

  await knex.schema.createTable('purchase_receipts', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('purchase_order_id').notNullable();
    table.string('receipt_number', 100).notNullable();
    table.date('received_on').notNullable();
    table.string('idempotency_key', 128).notNullable();
    table.text('notes').notNullable().defaultTo('');
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'purchase_receipts_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'receipt_number'],
      'purchase_receipts_tenant_number_unique',
    );
    table.unique(
      ['tenant_id', 'idempotency_key'],
      'purchase_receipts_tenant_idempotency_unique',
    );
    table.foreign(['tenant_id', 'purchase_order_id'])
      .references(['tenant_id', 'id']).inTable('purchase_orders').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
  });

  await knex.schema.createTable('purchase_receipt_lines', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('receipt_id').notNullable();
    table.uuid('purchase_order_id').notNullable();
    table.uuid('purchase_order_line_id').notNullable();
    table.decimal('quantity_received', 18, 3).notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'purchase_receipt_lines_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'receipt_id', 'purchase_order_line_id'],
      'purchase_receipt_lines_tenant_receipt_order_line_unique',
    );
    table.foreign(['tenant_id', 'receipt_id'])
      .references(['tenant_id', 'id']).inTable('purchase_receipts').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'purchase_order_id', 'purchase_order_line_id'])
      .references(['tenant_id', 'purchase_order_id', 'id'])
      .inTable('purchase_order_lines').onDelete('RESTRICT');
    table.check('quantity_received > 0', [], 'purchase_receipt_lines_quantity_positive');
  });

  await knex.schema.createTable('supplier_invoices', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('purchase_order_id').notNullable();
    table.uuid('supplier_id').notNullable();
    table.string('invoice_number', 120).notNullable();
    table.date('invoice_date').notNullable();
    table.string('currency', 3).notNullable();
    table.decimal('total_amount', 18, 2).notNullable();
    table.string('status', 24).notNullable();
    table.string('idempotency_key', 128).notNullable();
    table.uuid('exception_approval_instance_id').nullable();
    table.uuid('accepted_by').nullable();
    table.timestamp('accepted_at', { useTz: true }).nullable();
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'supplier_invoices_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'supplier_id', 'invoice_number'],
      'supplier_invoices_tenant_supplier_number_unique',
    );
    table.unique(
      ['tenant_id', 'idempotency_key'],
      'supplier_invoices_tenant_idempotency_unique',
    );
    table.foreign(['tenant_id', 'purchase_order_id'])
      .references(['tenant_id', 'id']).inTable('purchase_orders').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'supplier_id'])
      .references(['tenant_id', 'id']).inTable('procurement_suppliers').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'exception_approval_instance_id'])
      .references(['tenant_id', 'id']).inTable('workflow_instances').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'accepted_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check("currency ~ '^[A-Z]{3}$'", [], 'supplier_invoices_currency_valid');
    table.check('total_amount >= 0', [], 'supplier_invoices_amount_nonnegative');
    table.check(
      "status IN ('matched', 'exception_pending', 'exception_accepted')",
      [],
      'supplier_invoices_status_valid',
    );
    table.check(
      "((status = 'exception_accepted' AND accepted_by IS NOT NULL AND accepted_at IS NOT NULL) OR (status <> 'exception_accepted' AND accepted_by IS NULL AND accepted_at IS NULL))",
      [],
      'supplier_invoices_exception_acceptance_valid',
    );
    table.check(
      "status <> 'exception_pending' OR exception_approval_instance_id IS NOT NULL",
      [],
      'supplier_invoices_pending_requires_workflow',
    );
    table.index(['tenant_id', 'purchase_order_id', 'invoice_date'], 'supplier_invoices_order_date_idx');
  });

  await knex.schema.createTable('supplier_invoice_lines', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('invoice_id').notNullable();
    table.uuid('purchase_order_id').notNullable();
    table.uuid('purchase_order_line_id').notNullable();
    table.decimal('quantity_invoiced', 18, 3).notNullable();
    table.decimal('unit_price', 18, 4).notNullable();
    table.decimal('line_amount', 18, 2).notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'supplier_invoice_lines_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'invoice_id', 'purchase_order_line_id'],
      'supplier_invoice_lines_tenant_invoice_order_line_unique',
    );
    table.foreign(['tenant_id', 'invoice_id'])
      .references(['tenant_id', 'id']).inTable('supplier_invoices').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'purchase_order_id', 'purchase_order_line_id'])
      .references(['tenant_id', 'purchase_order_id', 'id'])
      .inTable('purchase_order_lines').onDelete('RESTRICT');
    table.check('quantity_invoiced > 0', [], 'supplier_invoice_lines_quantity_positive');
    table.check('unit_price >= 0', [], 'supplier_invoice_lines_price_nonnegative');
    table.check('line_amount >= 0', [], 'supplier_invoice_lines_amount_nonnegative');
    table.check(
      'line_amount = ROUND(quantity_invoiced * unit_price, 2)',
      [],
      'supplier_invoice_lines_amount_matches_price',
    );
  });

  await knex('permissions').insert(PERMISSIONS.map(([code, description]) => ({
    code,
    description,
  })));
  await knex('role_permissions').insert([
    ...PERMISSIONS.map(([permission]) => ({
      role_code: 'ORG_ADMIN',
      permission_code: permission,
    })),
    ...PERMISSIONS.map(([permission]) => ({
      role_code: 'PROCUREMENT_MANAGER',
      permission_code: permission,
    })),
  ]);

  await knex.raw(`
    CREATE FUNCTION enforce_purchase_order_immutable() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'purchase orders are immutable'
        USING ERRCODE = '55000';
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER purchase_orders_immutable
    BEFORE UPDATE OR DELETE ON purchase_orders
    FOR EACH ROW EXECUTE FUNCTION enforce_purchase_order_immutable();
  `);
  await knex.raw(`
    CREATE TRIGGER purchase_order_lines_immutable
    BEFORE UPDATE OR DELETE ON purchase_order_lines
    FOR EACH ROW EXECUTE FUNCTION enforce_purchase_order_immutable();
  `);
  await knex.raw(`
    CREATE FUNCTION enforce_purchase_order_line_insert() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF TG_OP <> 'INSERT' OR NOT EXISTS (
        SELECT 1 FROM purchase_orders
        WHERE tenant_id = NEW.tenant_id
          AND id = NEW.purchase_order_id
          AND xmin = pg_current_xact_id()::xid
      ) THEN
        RAISE EXCEPTION 'purchase order lines can only be created with their order'
          USING ERRCODE = '55000';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER purchase_order_lines_insert_guard
    BEFORE INSERT ON purchase_order_lines
    FOR EACH ROW EXECUTE FUNCTION enforce_purchase_order_line_insert();
  `);
  await knex.raw(`
    CREATE FUNCTION validate_purchase_order_on_commit() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      order_row record;
      expected_total numeric(24, 2);
      quote_line_count bigint;
      order_line_count bigint;
    BEGIN
      SELECT po.*, pr.status AS request_status, pr.awarded_quote_id,
          pr.award_idempotency_key, pr.currency AS request_currency,
          q.status AS quote_status, q.supplier_id AS quote_supplier_id,
          q.currency AS quote_currency
        INTO order_row
        FROM purchase_orders po
        JOIN purchase_requests pr
          ON pr.tenant_id = po.tenant_id AND pr.id = po.request_id
        JOIN procurement_quotes q
          ON q.tenant_id = po.tenant_id
          AND q.request_id = po.request_id
          AND q.id = po.quote_id
        WHERE po.tenant_id = NEW.tenant_id AND po.id = NEW.id;
      IF order_row.request_status IS DISTINCT FROM 'awarded'
        OR order_row.awarded_quote_id IS DISTINCT FROM NEW.quote_id
        OR order_row.award_idempotency_key IS DISTINCT FROM NEW.idempotency_key
        OR order_row.quote_status IS DISTINCT FROM 'awarded'
        OR order_row.quote_supplier_id IS DISTINCT FROM NEW.supplier_id
        OR order_row.quote_currency IS DISTINCT FROM NEW.currency
        OR order_row.request_currency IS DISTINCT FROM NEW.currency THEN
        RAISE EXCEPTION 'purchase order does not match awarded quote'
          USING ERRCODE = '23514';
      END IF;
      SELECT COUNT(*) INTO quote_line_count
        FROM procurement_quote_lines
        WHERE tenant_id = NEW.tenant_id
          AND request_id = NEW.request_id
          AND quote_id = NEW.quote_id;
      SELECT COUNT(*) INTO order_line_count
        FROM purchase_order_lines
        WHERE tenant_id = NEW.tenant_id AND purchase_order_id = NEW.id;
      IF quote_line_count = 0 OR order_line_count <> quote_line_count THEN
        RAISE EXCEPTION 'purchase order must contain every awarded quote line'
          USING ERRCODE = '23514';
      END IF;
      IF EXISTS (
        SELECT 1
          FROM procurement_quote_lines ql
          JOIN purchase_request_lines rl
            ON rl.tenant_id = ql.tenant_id
            AND rl.request_id = ql.request_id
            AND rl.id = ql.request_line_id
          LEFT JOIN purchase_order_lines pol
            ON pol.tenant_id = ql.tenant_id
            AND pol.purchase_order_id = NEW.id
            AND pol.request_line_id = ql.request_line_id
          WHERE ql.tenant_id = NEW.tenant_id
            AND ql.request_id = NEW.request_id
            AND ql.quote_id = NEW.quote_id
            AND (
              pol.id IS NULL
              OR pol.product_id IS DISTINCT FROM rl.product_id
              OR pol.line_number IS DISTINCT FROM rl.line_number
              OR pol.description IS DISTINCT FROM rl.description
              OR pol.quantity IS DISTINCT FROM rl.quantity
              OR pol.unit IS DISTINCT FROM rl.unit
              OR pol.unit_price IS DISTINCT FROM ql.unit_price
            )
      ) THEN
        RAISE EXCEPTION 'purchase order lines do not match awarded quote'
          USING ERRCODE = '23514';
      END IF;
      SELECT COALESCE(SUM(ROUND(rl.quantity * ql.unit_price, 2)), 0)
        INTO expected_total
        FROM procurement_quote_lines ql
        JOIN purchase_request_lines rl
          ON rl.tenant_id = ql.tenant_id
          AND rl.request_id = ql.request_id
          AND rl.id = ql.request_line_id
        WHERE ql.tenant_id = NEW.tenant_id
          AND ql.request_id = NEW.request_id
          AND ql.quote_id = NEW.quote_id;
      IF NEW.total_amount <> expected_total THEN
        RAISE EXCEPTION 'purchase order total does not match awarded quote'
          USING ERRCODE = '23514';
      END IF;
      RETURN NULL;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE CONSTRAINT TRIGGER purchase_orders_valid_on_commit
    AFTER INSERT ON purchase_orders
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION validate_purchase_order_on_commit();
  `);
  await knex.raw(`
    CREATE FUNCTION enforce_purchase_receipt_line() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      order_quantity numeric(18, 3);
      received_quantity numeric(18, 3);
    BEGIN
      IF TG_OP <> 'INSERT' THEN
        RAISE EXCEPTION 'purchase receipt lines are immutable'
          USING ERRCODE = '55000';
      END IF;
      SELECT quantity INTO order_quantity
        FROM purchase_order_lines
        WHERE tenant_id = NEW.tenant_id
          AND purchase_order_id = NEW.purchase_order_id
          AND id = NEW.purchase_order_line_id
        FOR UPDATE;
      IF order_quantity IS NULL THEN
        RAISE EXCEPTION 'receipt order line not found'
          USING ERRCODE = '23503';
      END IF;
      SELECT COALESCE(SUM(quantity_received), 0) INTO received_quantity
        FROM purchase_receipt_lines
        WHERE tenant_id = NEW.tenant_id
          AND purchase_order_line_id = NEW.purchase_order_line_id;
      IF received_quantity + NEW.quantity_received > order_quantity THEN
        RAISE EXCEPTION 'received quantity exceeds purchase order quantity'
          USING ERRCODE = '23514';
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM purchase_receipts
        WHERE tenant_id = NEW.tenant_id
          AND id = NEW.receipt_id
          AND purchase_order_id = NEW.purchase_order_id
          AND xmin = pg_current_xact_id()::xid
      ) THEN
        RAISE EXCEPTION 'receipt lines can only be created with their receipt'
          USING ERRCODE = '23514';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER purchase_receipt_lines_guard
    BEFORE INSERT OR UPDATE OR DELETE ON purchase_receipt_lines
    FOR EACH ROW EXECUTE FUNCTION enforce_purchase_receipt_line();
  `);
  await knex.raw(`
    CREATE FUNCTION enforce_purchase_receipt_immutable() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'purchase receipts are immutable'
        USING ERRCODE = '55000';
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER purchase_receipts_immutable
    BEFORE UPDATE OR DELETE ON purchase_receipts
    FOR EACH ROW EXECUTE FUNCTION enforce_purchase_receipt_immutable();
  `);
  await knex.raw(`
    CREATE FUNCTION validate_purchase_receipt_on_commit() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM purchase_receipt_lines
        WHERE tenant_id = NEW.tenant_id AND receipt_id = NEW.id
      ) THEN
        RAISE EXCEPTION 'purchase receipt must contain at least one line'
          USING ERRCODE = '23514';
      END IF;
      RETURN NULL;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE CONSTRAINT TRIGGER purchase_receipts_valid_on_commit
    AFTER INSERT ON purchase_receipts
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION validate_purchase_receipt_on_commit();
  `);
  await knex.raw(`
    CREATE FUNCTION enforce_supplier_invoice_line() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      locked_order_line uuid;
    BEGIN
      IF TG_OP <> 'INSERT' THEN
        RAISE EXCEPTION 'supplier invoice lines are immutable'
          USING ERRCODE = '55000';
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM supplier_invoices
        WHERE tenant_id = NEW.tenant_id
          AND id = NEW.invoice_id
          AND xmin = pg_current_xact_id()::xid
      ) THEN
        RAISE EXCEPTION 'supplier invoice lines can only be created with their invoice'
          USING ERRCODE = '55000';
      END IF;
      SELECT id INTO locked_order_line
        FROM purchase_order_lines
        WHERE tenant_id = NEW.tenant_id
          AND purchase_order_id = NEW.purchase_order_id
          AND id = NEW.purchase_order_line_id
        FOR UPDATE;
      IF locked_order_line IS NULL THEN
        RAISE EXCEPTION 'supplier invoice order line not found'
          USING ERRCODE = '23503';
      END IF;
      IF NOT EXISTS (
        SELECT 1
          FROM supplier_invoices i
          JOIN purchase_orders po
            ON po.tenant_id = i.tenant_id AND po.id = i.purchase_order_id
          WHERE i.tenant_id = NEW.tenant_id
            AND i.id = NEW.invoice_id
            AND i.purchase_order_id = NEW.purchase_order_id
            AND i.supplier_id = po.supplier_id
            AND i.currency = po.currency
      ) THEN
        RAISE EXCEPTION 'supplier invoice does not match purchase order supplier or currency'
          USING ERRCODE = '23514';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER supplier_invoice_lines_guard
    BEFORE INSERT OR UPDATE OR DELETE ON supplier_invoice_lines
    FOR EACH ROW EXECUTE FUNCTION enforce_supplier_invoice_line();
  `);
  await knex.raw(`
    CREATE FUNCTION enforce_supplier_invoice_state() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      approval_state text;
      approval_subject_type text;
      approval_subject_id uuid;
      invoice_line_total numeric(24, 2);
    BEGIN
      IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'supplier invoices cannot be deleted'
          USING ERRCODE = '55000';
      END IF;
      IF TG_OP = 'INSERT' THEN
        IF NEW.status NOT IN ('matched', 'exception_pending')
          OR NEW.accepted_by IS NOT NULL OR NEW.accepted_at IS NOT NULL THEN
          RAISE EXCEPTION 'invalid initial supplier invoice state'
            USING ERRCODE = '55000';
        END IF;
        IF NEW.status = 'exception_pending' THEN
            SELECT subject_type, subject_id INTO approval_subject_type, approval_subject_id
              FROM workflow_instances
              WHERE tenant_id = NEW.tenant_id
                AND id = NEW.exception_approval_instance_id;
            IF approval_subject_type IS DISTINCT FROM 'SUPPLIER_INVOICE'
              OR approval_subject_id IS DISTINCT FROM NEW.id THEN
              RAISE EXCEPTION 'supplier invoice exception workflow does not match invoice'
                USING ERRCODE = '23514';
            END IF;
        END IF;
        RETURN NEW;
      END IF;
      IF (NEW.tenant_id, NEW.id, NEW.purchase_order_id, NEW.supplier_id,
          NEW.invoice_number, NEW.invoice_date, NEW.currency, NEW.total_amount,
          NEW.idempotency_key, NEW.exception_approval_instance_id,
          NEW.created_by, NEW.created_at)
        IS DISTINCT FROM
         (OLD.tenant_id, OLD.id, OLD.purchase_order_id, OLD.supplier_id,
          OLD.invoice_number, OLD.invoice_date, OLD.currency, OLD.total_amount,
          OLD.idempotency_key, OLD.exception_approval_instance_id,
          OLD.created_by, OLD.created_at)
        OR OLD.status <> 'exception_pending'
        OR NEW.status <> 'exception_accepted'
        OR NEW.accepted_by IS NULL
        OR NEW.accepted_at IS NULL THEN
        RAISE EXCEPTION 'invalid supplier invoice mutation'
          USING ERRCODE = '55000';
      END IF;
      SELECT state INTO approval_state
        FROM workflow_instances
        WHERE tenant_id = NEW.tenant_id AND id = NEW.exception_approval_instance_id
        FOR UPDATE;
      IF approval_state IS DISTINCT FROM 'approved' THEN
        RAISE EXCEPTION 'supplier invoice exception approval required'
          USING ERRCODE = '23514';
      END IF;
      SELECT COALESCE(SUM(line_amount), 0) INTO invoice_line_total
        FROM supplier_invoice_lines
        WHERE tenant_id = NEW.tenant_id AND invoice_id = NEW.id;
      IF invoice_line_total <> NEW.total_amount THEN
        RAISE EXCEPTION 'supplier invoice total does not match its lines'
          USING ERRCODE = '23514';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER supplier_invoices_state_guard
    BEFORE INSERT OR UPDATE OR DELETE ON supplier_invoices
    FOR EACH ROW EXECUTE FUNCTION enforce_supplier_invoice_state();
  `);
  await knex.raw(`
    CREATE FUNCTION validate_supplier_invoice_on_commit() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      line_total numeric(24, 2);
      invoice_line_count bigint;
      received_quantity numeric(24, 3);
      invoiced_quantity numeric(24, 3);
      line_row record;
    BEGIN
      SELECT COALESCE(SUM(line_amount), 0) INTO line_total
        FROM supplier_invoice_lines
        WHERE tenant_id = NEW.tenant_id AND invoice_id = NEW.id;
      SELECT COUNT(*) INTO invoice_line_count
        FROM supplier_invoice_lines
        WHERE tenant_id = NEW.tenant_id AND invoice_id = NEW.id;
      IF invoice_line_count = 0 THEN
        RAISE EXCEPTION 'supplier invoice must contain at least one line'
          USING ERRCODE = '23514';
      END IF;
      IF line_total <> NEW.total_amount THEN
        RAISE EXCEPTION 'supplier invoice total does not match its lines'
          USING ERRCODE = '23514';
      END IF;
      IF NEW.status = 'matched' THEN
        IF EXISTS (
          SELECT 1
            FROM supplier_invoice_lines il
            JOIN purchase_order_lines pol
              ON pol.tenant_id = il.tenant_id
              AND pol.purchase_order_id = il.purchase_order_id
              AND pol.id = il.purchase_order_line_id
            WHERE il.tenant_id = NEW.tenant_id
              AND il.invoice_id = NEW.id
              AND (
                il.unit_price <> pol.unit_price
                OR il.quantity_invoiced > COALESCE((
                  SELECT SUM(rl.quantity_received)
                    FROM purchase_receipt_lines rl
                    WHERE rl.tenant_id = il.tenant_id
                      AND rl.purchase_order_line_id = il.purchase_order_line_id
                ), 0)
              )
        ) THEN
          RAISE EXCEPTION 'supplier invoice is not an exact three-way match'
            USING ERRCODE = '23514';
        END IF;
        FOR line_row IN
          SELECT purchase_order_line_id, quantity_invoiced
            FROM supplier_invoice_lines
            WHERE tenant_id = NEW.tenant_id AND invoice_id = NEW.id
        LOOP
          SELECT COALESCE(SUM(quantity_received), 0)
            INTO received_quantity
            FROM purchase_receipt_lines
            WHERE tenant_id = NEW.tenant_id
              AND purchase_order_line_id = line_row.purchase_order_line_id;
          SELECT COALESCE(SUM(il.quantity_invoiced), 0)
            INTO invoiced_quantity
            FROM supplier_invoice_lines il
            JOIN supplier_invoices si
              ON si.tenant_id = il.tenant_id AND si.id = il.invoice_id
            WHERE il.tenant_id = NEW.tenant_id
              AND il.purchase_order_line_id = line_row.purchase_order_line_id
              AND si.status IN ('matched', 'exception_accepted');
          IF invoiced_quantity > received_quantity THEN
            RAISE EXCEPTION 'invoiced quantity exceeds received quantity'
              USING ERRCODE = '23514';
          END IF;
        END LOOP;
      ELSIF NEW.exception_approval_instance_id IS NULL THEN
        RAISE EXCEPTION 'supplier invoice exception requires workflow approval'
          USING ERRCODE = '23514';
      END IF;
      RETURN NULL;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE CONSTRAINT TRIGGER supplier_invoices_valid_on_commit
    AFTER INSERT OR UPDATE ON supplier_invoices
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION validate_supplier_invoice_on_commit();
  `);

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
  await knex.raw('DROP TRIGGER IF EXISTS supplier_invoices_valid_on_commit ON supplier_invoices');
  await knex.raw('DROP TRIGGER IF EXISTS supplier_invoices_state_guard ON supplier_invoices');
  await knex.raw('DROP TRIGGER IF EXISTS supplier_invoice_lines_guard ON supplier_invoice_lines');
  await knex.raw('DROP TRIGGER IF EXISTS purchase_receipts_valid_on_commit ON purchase_receipts');
  await knex.raw('DROP TRIGGER IF EXISTS purchase_receipts_immutable ON purchase_receipts');
  await knex.raw('DROP TRIGGER IF EXISTS purchase_receipt_lines_guard ON purchase_receipt_lines');
  await knex.raw('DROP TRIGGER IF EXISTS purchase_order_lines_insert_guard ON purchase_order_lines');
  await knex.raw('DROP TRIGGER IF EXISTS purchase_orders_valid_on_commit ON purchase_orders');
  await knex.raw('DROP TRIGGER IF EXISTS purchase_order_lines_immutable ON purchase_order_lines');
  await knex.raw('DROP TRIGGER IF EXISTS purchase_orders_immutable ON purchase_orders');
  await knex.raw('DROP FUNCTION IF EXISTS validate_supplier_invoice_on_commit()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_supplier_invoice_state()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_supplier_invoice_line()');
  await knex.raw('DROP FUNCTION IF EXISTS validate_purchase_receipt_on_commit()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_purchase_receipt_immutable()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_purchase_receipt_line()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_purchase_order_line_insert()');
  await knex.raw('DROP FUNCTION IF EXISTS validate_purchase_order_on_commit()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_purchase_order_immutable()');

  for (const table of [...TABLES].reverse()) await knex.schema.dropTableIfExists(table);
  await knex('role_permissions')
    .whereIn('permission_code', PERMISSIONS.map(([permission]) => permission))
    .del();
  await knex('permissions')
    .whereIn('code', PERMISSIONS.map(([permission]) => permission))
    .del();
};
