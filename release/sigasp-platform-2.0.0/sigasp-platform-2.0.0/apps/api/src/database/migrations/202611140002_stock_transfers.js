const TRANSFER_PERMISSIONS = [
  ['transfers:read', 'Consulter les transferts internes'],
  ['transfers:create', 'Créer des transferts internes'],
  ['transfers:execute', 'Exécuter des transferts internes'],
  ['transfers:cancel', 'Annuler des transferts internes en attente'],
];

exports.up = async function up(knex) {
  await knex.schema.alterTable('warehouse_locations', (table) => {
    table.unique(
      ['tenant_id', 'warehouse_id', 'id'],
      'warehouse_locations_tenant_warehouse_id_unique',
    );
  });

  await knex.schema.createTable('stock_transfers', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('warehouse_id').notNullable();
    table.uuid('source_location_id').notNullable();
    table.uuid('destination_location_id').notNullable();
    table.string('status', 16).notNullable().defaultTo('pending');
    table.string('idempotency_key', 128).notNullable();
    table.text('reason').notNullable();
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('executed_at', { useTz: true }).nullable();
    table.timestamp('cancelled_at', { useTz: true }).nullable();
    table.unique(['tenant_id', 'id'], 'stock_transfers_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'idempotency_key'],
      'stock_transfers_tenant_idempotency_unique',
    );
    table.foreign(['tenant_id', 'warehouse_id'])
      .references(['tenant_id', 'id']).inTable('warehouses').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'warehouse_id', 'source_location_id'])
      .references(['tenant_id', 'warehouse_id', 'id'])
      .inTable('warehouse_locations')
      .onDelete('RESTRICT');
    table.foreign(['tenant_id', 'warehouse_id', 'destination_location_id'])
      .references(['tenant_id', 'warehouse_id', 'id'])
      .inTable('warehouse_locations')
      .onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.check(
      "status IN ('pending', 'completed', 'cancelled')",
      [],
      'stock_transfers_status_valid',
    );
    table.check(
      'source_location_id <> destination_location_id',
      [],
      'stock_transfers_locations_differ',
    );
    table.index(
      ['tenant_id', 'status', 'created_at', 'id'],
      'stock_transfers_tenant_status_created_idx',
    );
  });

  await knex.schema.createTable('stock_transfer_lines', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('transfer_id').notNullable();
    table.uuid('product_id').notNullable();
    table.integer('quantity').notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'stock_transfer_lines_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'transfer_id', 'product_id'],
      'stock_transfer_lines_tenant_transfer_product_unique',
    );
    table.foreign(['tenant_id', 'transfer_id'])
      .references(['tenant_id', 'id']).inTable('stock_transfers').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'product_id'])
      .references(['tenant_id', 'id']).inTable('products').onDelete('RESTRICT');
    table.check('quantity > 0', [], 'stock_transfer_lines_quantity_positive');
  });

  await knex('permissions').insert(TRANSFER_PERMISSIONS.map(([code, description]) => ({
    code,
    description,
  })));
  await knex('role_permissions').insert(
    TRANSFER_PERMISSIONS.map(([permission]) => ({
      role_code: 'ORG_ADMIN',
      permission_code: permission,
    })),
  );
  await knex('role_permissions').insert([
    ...TRANSFER_PERMISSIONS.map(([permission]) => ({
      role_code: 'STOCK_MANAGER',
      permission_code: permission,
    })),
    {
      role_code: 'STOCK_VIEWER',
      permission_code: 'transfers:read',
    },
  ]);

  await knex.raw(`
    CREATE FUNCTION enforce_stock_transfer_state() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'stock_transfers cannot be deleted'
          USING ERRCODE = '55000';
      END IF;

      IF TG_OP = 'INSERT' THEN
        IF NEW.status <> 'pending' THEN
          RAISE EXCEPTION 'stock_transfers must start pending'
            USING ERRCODE = '55000';
        END IF;
        RETURN NEW;
      END IF;

      IF OLD.status <> 'pending'
        OR NEW.status NOT IN ('completed', 'cancelled')
        OR (NEW.tenant_id, NEW.id, NEW.warehouse_id, NEW.source_location_id,
          NEW.destination_location_id, NEW.idempotency_key, NEW.reason,
          NEW.created_by, NEW.created_at)
          IS DISTINCT FROM
          (OLD.tenant_id, OLD.id, OLD.warehouse_id, OLD.source_location_id,
          OLD.destination_location_id, OLD.idempotency_key, OLD.reason,
          OLD.created_by, OLD.created_at)
        OR (NEW.status = 'completed' AND
          (NEW.executed_at IS NULL OR NEW.cancelled_at IS NOT NULL))
        OR (NEW.status = 'cancelled' AND
          (NEW.cancelled_at IS NULL OR NEW.executed_at IS NOT NULL)) THEN
        RAISE EXCEPTION 'invalid stock transfer state transition'
          USING ERRCODE = '55000';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER stock_transfers_state_guard
    BEFORE INSERT OR UPDATE OR DELETE ON stock_transfers
    FOR EACH ROW EXECUTE FUNCTION enforce_stock_transfer_state();
  `);
  await knex.raw(`
    CREATE FUNCTION enforce_stock_transfer_line_state() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    DECLARE
      transfer_status TEXT;
    BEGIN
      IF TG_OP <> 'INSERT' THEN
        RAISE EXCEPTION 'stock_transfer_lines are immutable'
          USING ERRCODE = '55000';
      END IF;

      SELECT status INTO transfer_status
      FROM stock_transfers
      WHERE tenant_id = NEW.tenant_id AND id = NEW.transfer_id;
      IF transfer_status IS DISTINCT FROM 'pending' THEN
        RAISE EXCEPTION 'lines can only be added to pending transfers'
          USING ERRCODE = '55000';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER stock_transfer_lines_immutable
    BEFORE INSERT OR UPDATE OR DELETE ON stock_transfer_lines
    FOR EACH ROW EXECUTE FUNCTION enforce_stock_transfer_line_state();
  `);
  await knex.raw(`
    CREATE FUNCTION require_stock_transfer_line() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM stock_transfer_lines
        WHERE tenant_id = NEW.tenant_id AND transfer_id = NEW.id
      ) THEN
        RAISE EXCEPTION 'stock transfer must contain at least one line'
          USING ERRCODE = '23514';
      END IF;
      RETURN NULL;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE CONSTRAINT TRIGGER stock_transfers_require_line
    AFTER INSERT ON stock_transfers
    DEFERRABLE INITIALLY DEFERRED
    FOR EACH ROW EXECUTE FUNCTION require_stock_transfer_line();
  `);

  for (const table of ['stock_transfers', 'stock_transfer_lines']) {
    await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', [table]);
    await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', [table]);
    await knex.raw(
      "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
      [`${table}_tenant_isolation`, table],
    );
  }
};

exports.down = async function down(knex) {
  await knex.raw('DROP TRIGGER IF EXISTS stock_transfers_require_line ON stock_transfers');
  await knex.raw('DROP TRIGGER IF EXISTS stock_transfer_lines_immutable ON stock_transfer_lines');
  await knex.raw('DROP TRIGGER IF EXISTS stock_transfers_state_guard ON stock_transfers');
  await knex.raw('DROP FUNCTION IF EXISTS require_stock_transfer_line()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_stock_transfer_line_state()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_stock_transfer_state()');
  await knex.schema.dropTableIfExists('stock_transfer_lines');
  await knex.schema.dropTableIfExists('stock_transfers');
  await knex('role_permissions')
    .whereIn('permission_code', TRANSFER_PERMISSIONS.map(([permission]) => permission))
    .del();
  await knex('permissions')
    .whereIn('code', TRANSFER_PERMISSIONS.map(([permission]) => permission))
    .del();
  await knex.schema.alterTable('warehouse_locations', (table) => {
    table.dropUnique(
      ['tenant_id', 'warehouse_id', 'id'],
      'warehouse_locations_tenant_warehouse_id_unique',
    );
  });
};
