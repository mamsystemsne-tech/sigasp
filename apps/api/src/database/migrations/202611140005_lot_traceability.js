const LOT_PERMISSIONS = [
  ['lots:read', 'Consulter les lots et leurs soldes'],
  ['lots:create', 'Créer des lots traçables'],
  ['lots:recall', 'Rappeler un lot et bloquer ses mouvements'],
];

exports.up = async function up(knex) {
  await knex.schema.alterTable('products', (table) => {
    table.boolean('lot_tracking_enabled').notNullable().defaultTo(false);
    table.boolean('expiry_tracking_enabled').notNullable().defaultTo(false);
    table.check(
      'NOT expiry_tracking_enabled OR lot_tracking_enabled',
      [],
      'products_expiry_requires_lot_tracking',
    );
  });

  await knex.schema.createTable('product_lots', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('product_id').notNullable();
    table.string('lot_number', 100).notNullable();
    table.date('manufactured_on').nullable();
    table.date('expires_on').nullable();
    table.string('status', 16).notNullable().defaultTo('active');
    table.string('idempotency_key', 128).notNullable();
    table.text('recall_reason').nullable();
    table.uuid('recalled_by').nullable();
    table.timestamp('recalled_at', { useTz: true }).nullable();
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'product_lots_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'product_id', 'id'],
      'product_lots_tenant_product_id_unique',
    );
    table.unique(
      ['tenant_id', 'product_id', 'lot_number'],
      'product_lots_tenant_product_number_unique',
    );
    table.unique(['tenant_id', 'idempotency_key'], 'product_lots_tenant_idempotency_unique');
    table.foreign(['tenant_id', 'product_id'])
      .references(['tenant_id', 'id']).inTable('products').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'recalled_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check("status IN ('active', 'recalled')", [], 'product_lots_status_valid');
    table.check(
      "lot_number = upper(btrim(lot_number)) AND btrim(lot_number) <> ''",
      [],
      'product_lots_number_normalized',
    );
    table.check("btrim(idempotency_key) <> ''", [], 'product_lots_idempotency_nonempty');
    table.check(
      'expires_on IS NULL OR manufactured_on IS NULL OR manufactured_on <= expires_on',
      [],
      'product_lots_date_order_valid',
    );
    table.check(
      "(status = 'recalled') = (recall_reason IS NOT NULL AND btrim(recall_reason) <> '' AND recalled_at IS NOT NULL)",
      [],
      'product_lots_recall_fields_valid',
    );
    table.index(
      ['tenant_id', 'product_id', 'expires_on', 'lot_number'],
      'product_lots_tenant_product_expiry_idx',
    );
  });

  await knex.schema.alterTable('stock_entries', (table) => {
    table.uuid('lot_id').nullable();
    table.foreign(['tenant_id', 'product_id', 'lot_id'], 'stock_entries_tenant_product_lot_fk')
      .references(['tenant_id', 'product_id', 'id'])
      .inTable('product_lots')
      .onDelete('RESTRICT');
    table.index(
      ['tenant_id', 'product_id', 'lot_id', 'location_id', 'created_at'],
      'stock_entries_tenant_product_lot_location_idx',
    );
  });

  await knex.schema.alterTable('stock_transfer_lines', (table) => {
    table.dropUnique(
      ['tenant_id', 'transfer_id', 'product_id'],
      'stock_transfer_lines_tenant_transfer_product_unique',
    );
    table.uuid('lot_id').nullable();
    table.foreign(['tenant_id', 'product_id', 'lot_id'], 'stock_transfer_lines_tenant_product_lot_fk')
      .references(['tenant_id', 'product_id', 'id'])
      .inTable('product_lots')
      .onDelete('RESTRICT');
  });
  await knex.raw(`
    CREATE UNIQUE INDEX stock_transfer_lines_tenant_product_lot_unique
      ON stock_transfer_lines (tenant_id, transfer_id, product_id, lot_id)
      WHERE lot_id IS NOT NULL
  `);
  await knex.raw(`
    CREATE UNIQUE INDEX stock_transfer_lines_tenant_product_untracked_unique
      ON stock_transfer_lines (tenant_id, transfer_id, product_id)
      WHERE lot_id IS NULL
  `);

  await knex('permissions').insert(LOT_PERMISSIONS.map(([code, description]) => ({
    code,
    description,
  })));
  await knex('role_permissions').insert([
    ...LOT_PERMISSIONS.map(([permission]) => ({
      role_code: 'ORG_ADMIN',
      permission_code: permission,
    })),
    ...LOT_PERMISSIONS.map(([permission]) => ({
      role_code: 'STOCK_MANAGER',
      permission_code: permission,
    })),
    { role_code: 'STOCK_VIEWER', permission_code: 'lots:read' },
  ]);

  await knex.raw(`
    CREATE FUNCTION enforce_product_lot_policy_update() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF (NEW.lot_tracking_enabled, NEW.expiry_tracking_enabled)
        IS DISTINCT FROM
         (OLD.lot_tracking_enabled, OLD.expiry_tracking_enabled)
        AND EXISTS (
          SELECT 1 FROM stock_entries
          WHERE tenant_id = OLD.tenant_id AND product_id = OLD.id
          UNION ALL
          SELECT 1 FROM product_lots
          WHERE tenant_id = OLD.tenant_id AND product_id = OLD.id
          UNION ALL
          SELECT 1 FROM stock_transfer_lines
          WHERE tenant_id = OLD.tenant_id AND product_id = OLD.id
        ) THEN
        RAISE EXCEPTION 'lot tracking policy cannot change after stock movements'
          USING ERRCODE = '55000';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER products_lot_policy_guard
    BEFORE UPDATE OF lot_tracking_enabled, expiry_tracking_enabled ON products
    FOR EACH ROW EXECUTE FUNCTION enforce_product_lot_policy_update();
  `);

  await knex.raw(`
    CREATE FUNCTION enforce_product_lot_state() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      lot_tracking boolean;
      expiry_tracking boolean;
    BEGIN
      IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'product lots cannot be deleted'
          USING ERRCODE = '55000';
      END IF;
      IF TG_OP = 'INSERT' THEN
        SELECT lot_tracking_enabled, expiry_tracking_enabled
          INTO lot_tracking, expiry_tracking
          FROM products
          WHERE tenant_id = NEW.tenant_id AND id = NEW.product_id
          FOR SHARE;
        IF lot_tracking IS DISTINCT FROM true THEN
          RAISE EXCEPTION 'product is not configured for lot tracking'
            USING ERRCODE = '23514';
        END IF;
        IF expiry_tracking IS TRUE AND NEW.expires_on IS NULL THEN
          RAISE EXCEPTION 'expiry-tracked products require a lot expiry date'
            USING ERRCODE = '23514';
        END IF;
        IF NEW.status <> 'active'
          OR NEW.recall_reason IS NOT NULL
          OR NEW.recalled_by IS NOT NULL
          OR NEW.recalled_at IS NOT NULL THEN
          RAISE EXCEPTION 'new lots must be active'
            USING ERRCODE = '55000';
        END IF;
        RETURN NEW;
      END IF;
      IF (NEW.tenant_id, NEW.id, NEW.product_id, NEW.lot_number,
          NEW.manufactured_on, NEW.expires_on, NEW.idempotency_key,
          NEW.created_by, NEW.created_at)
        IS DISTINCT FROM
         (OLD.tenant_id, OLD.id, OLD.product_id, OLD.lot_number,
          OLD.manufactured_on, OLD.expires_on, OLD.idempotency_key,
          OLD.created_by, OLD.created_at)
        OR OLD.status <> 'active'
        OR NEW.status <> 'recalled'
        OR NEW.recall_reason IS NULL
        OR NEW.recalled_at IS NULL THEN
        RAISE EXCEPTION 'invalid product lot mutation'
          USING ERRCODE = '55000';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER product_lots_state_guard
    BEFORE INSERT OR UPDATE OR DELETE ON product_lots
    FOR EACH ROW EXECUTE FUNCTION enforce_product_lot_state();
  `);

  await knex.raw(`
    CREATE FUNCTION enforce_stock_entry_lot() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      lot_tracking boolean;
      expiry_tracking boolean;
      lot_status text;
      expiry_date date;
    BEGIN
      SELECT lot_tracking_enabled, expiry_tracking_enabled
        INTO lot_tracking, expiry_tracking
        FROM products
        WHERE tenant_id = NEW.tenant_id AND id = NEW.product_id
        FOR SHARE;
      IF lot_tracking IS TRUE AND NEW.lot_id IS NULL THEN
        RAISE EXCEPTION 'lot-tracked products require a lot on every movement'
          USING ERRCODE = '23514';
      END IF;
      IF lot_tracking IS DISTINCT FROM true AND NEW.lot_id IS NOT NULL THEN
        RAISE EXCEPTION 'non-tracked products cannot reference a lot'
          USING ERRCODE = '23514';
      END IF;
      IF NEW.lot_id IS NOT NULL THEN
        SELECT status, expires_on INTO lot_status, expiry_date
          FROM product_lots
          WHERE tenant_id = NEW.tenant_id
            AND product_id = NEW.product_id
            AND id = NEW.lot_id
          FOR SHARE;
        IF lot_status IS DISTINCT FROM 'active' THEN
          RAISE EXCEPTION 'recalled or unknown lot cannot be moved'
            USING ERRCODE = '23514';
        END IF;
        IF expiry_tracking IS TRUE AND expiry_date IS NULL THEN
          RAISE EXCEPTION 'expiry-tracked products require a lot expiry date'
            USING ERRCODE = '23514';
        END IF;
        IF expiry_date IS NOT NULL AND expiry_date < CURRENT_DATE THEN
          RAISE EXCEPTION 'expired lot cannot be moved'
            USING ERRCODE = '23514';
        END IF;
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER stock_entries_lot_guard
    BEFORE INSERT ON stock_entries
    FOR EACH ROW EXECUTE FUNCTION enforce_stock_entry_lot();
  `);
  await knex.raw(`
    CREATE FUNCTION enforce_stock_transfer_line_lot() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      lot_tracking boolean;
      expiry_tracking boolean;
      lot_status text;
      expiry_date date;
    BEGIN
      SELECT lot_tracking_enabled, expiry_tracking_enabled
        INTO lot_tracking, expiry_tracking
        FROM products
        WHERE tenant_id = NEW.tenant_id AND id = NEW.product_id
        FOR SHARE;
      IF lot_tracking IS TRUE AND NEW.lot_id IS NULL THEN
        RAISE EXCEPTION 'lot-tracked transfer lines require a lot'
          USING ERRCODE = '23514';
      END IF;
      IF lot_tracking IS DISTINCT FROM true AND NEW.lot_id IS NOT NULL THEN
        RAISE EXCEPTION 'non-tracked transfer lines cannot reference a lot'
          USING ERRCODE = '23514';
      END IF;
      IF NEW.lot_id IS NOT NULL THEN
        SELECT status, expires_on INTO lot_status, expiry_date
          FROM product_lots
          WHERE tenant_id = NEW.tenant_id
            AND product_id = NEW.product_id
            AND id = NEW.lot_id
          FOR SHARE;
        IF lot_status IS DISTINCT FROM 'active'
          OR (expiry_tracking IS TRUE AND expiry_date IS NULL)
          OR (expiry_date IS NOT NULL AND expiry_date < CURRENT_DATE) THEN
          RAISE EXCEPTION 'recalled or expired lot cannot be transferred'
            USING ERRCODE = '23514';
        END IF;
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER stock_transfer_lines_lot_guard
    BEFORE INSERT ON stock_transfer_lines
    FOR EACH ROW EXECUTE FUNCTION enforce_stock_transfer_line_lot();
  `);

  await knex.raw('ALTER TABLE product_lots ENABLE ROW LEVEL SECURITY');
  await knex.raw('ALTER TABLE product_lots FORCE ROW LEVEL SECURITY');
  await knex.raw(
    "CREATE POLICY product_lots_tenant_isolation ON product_lots USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
  );
};

exports.down = async function down(knex) {
  await knex.raw('DROP TRIGGER IF EXISTS stock_entries_lot_guard ON stock_entries');
  await knex.raw('DROP TRIGGER IF EXISTS stock_transfer_lines_lot_guard ON stock_transfer_lines');
  await knex.raw('DROP TRIGGER IF EXISTS product_lots_state_guard ON product_lots');
  await knex.raw('DROP TRIGGER IF EXISTS products_lot_policy_guard ON products');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_stock_entry_lot()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_stock_transfer_line_lot()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_product_lot_state()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_product_lot_policy_update()');

  await knex.raw('DROP INDEX IF EXISTS stock_transfer_lines_tenant_product_lot_unique');
  await knex.raw('DROP INDEX IF EXISTS stock_transfer_lines_tenant_product_untracked_unique');
  await knex.schema.alterTable('stock_transfer_lines', (table) => {
    table.dropForeign(
      ['tenant_id', 'product_id', 'lot_id'],
      'stock_transfer_lines_tenant_product_lot_fk',
    );
    table.dropColumn('lot_id');
    table.unique(
      ['tenant_id', 'transfer_id', 'product_id'],
      'stock_transfer_lines_tenant_transfer_product_unique',
    );
  });
  await knex.schema.alterTable('stock_entries', (table) => {
    table.dropForeign(
      ['tenant_id', 'product_id', 'lot_id'],
      'stock_entries_tenant_product_lot_fk',
    );
    table.dropIndex(
      ['tenant_id', 'product_id', 'lot_id', 'location_id', 'created_at'],
      'stock_entries_tenant_product_lot_location_idx',
    );
    table.dropColumn('lot_id');
  });
  await knex.schema.dropTableIfExists('product_lots');
  await knex.raw('ALTER TABLE products DROP CONSTRAINT products_expiry_requires_lot_tracking');
  await knex.schema.alterTable('products', (table) => {
    table.dropColumn('expiry_tracking_enabled');
    table.dropColumn('lot_tracking_enabled');
  });
  await knex('role_permissions')
    .whereIn('permission_code', LOT_PERMISSIONS.map(([permission]) => permission))
    .del();
  await knex('permissions')
    .whereIn('code', LOT_PERMISSIONS.map(([permission]) => permission))
    .del();
};
