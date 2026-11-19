const tenantPolicyExpression = `(tenant_id::text = current_setting('app.tenant_id', true) OR organization_id::text = current_setting('app.organization_id', true))`;

async function ensurePostgresPolicy(knex, tableName, policyName) {
  await knex.raw(`ALTER TABLE ${tableName} ENABLE ROW LEVEL SECURITY`);
  await knex.raw(`ALTER TABLE ${tableName} FORCE ROW LEVEL SECURITY`);
  await knex.raw(`DROP POLICY IF EXISTS ${policyName} ON ${tableName}`);
  await knex.raw(`CREATE POLICY ${policyName} ON ${tableName} FOR ALL USING (${tenantPolicyExpression}) WITH CHECK (${tenantPolicyExpression})`);
}

async function ensurePostgresForeignKey(knex, tableName, constraintName, columnName, targetTable, targetColumn, onDelete) {
  await knex.raw(
    `
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = ?
          AND conrelid = ?::regclass
      ) THEN
        ALTER TABLE ${tableName}
          ADD CONSTRAINT ${constraintName}
          FOREIGN KEY (${columnName})
          REFERENCES ${targetTable}(${targetColumn})
          ON DELETE ${onDelete};
      END IF;
    END $$;
    `,
    [constraintName, tableName]
  );
}

exports.up = async function (knex) {
  const isPostgres = knex.client.config.client === 'pg' || knex.client.config.client === 'postgresql';

  const manufacturersExists = await knex.schema.hasTable('manufacturers');
  if (!manufacturersExists) {
    await knex.schema.createTable('manufacturers', (table) => {
      table.bigIncrements('id').primary();
      if (isPostgres) {
        table.uuid('tenant_id').notNullable();
      } else {
        table.string('tenant_id', 36).notNullable();
      }
      table.integer('organization_id').unsigned().notNullable();
      table.text('name').notNullable();
      table.text('country').nullable();
      table.boolean('who_prequalified').notNullable().defaultTo(false);
      table.jsonb('certification').notNullable().defaultTo('{}');
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

      table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
      table.index(['tenant_id']);
      table.index(['organization_id']);
      table.index(['name']);
    });

  }

  if (isPostgres) {
    await ensurePostgresPolicy(knex, 'manufacturers', 'manufacturers_tenant_isolation');
  }

  const capabilitiesExists = await knex.schema.hasTable('product_service_capabilities');
  if (!capabilitiesExists) {
    await knex.schema.createTable('product_service_capabilities', (table) => {
      table.bigIncrements('id').primary();
      if (isPostgres) {
        table.uuid('tenant_id').notNullable();
      } else {
        table.string('tenant_id', 36).notNullable();
      }
      table.integer('organization_id').unsigned().notNullable();
      table.bigInteger('product_id').unsigned().notNullable();
      table.text('service_code').notNullable();
      table.boolean('enabled').notNullable().defaultTo(true);
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

      table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
      table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE');
      table.index(['tenant_id']);
      table.index(['organization_id']);
      table.index(['product_id']);
      table.index(['service_code']);
      table.unique(['product_id', 'service_code']);
    });

  }

  if (isPostgres) {
    await ensurePostgresPolicy(knex, 'product_service_capabilities', 'product_service_capabilities_tenant_isolation');
  }

  const channelsExists = await knex.schema.hasTable('product_channels');
  if (!channelsExists) {
    await knex.schema.createTable('product_channels', (table) => {
      table.bigIncrements('id').primary();
      if (isPostgres) {
        table.uuid('tenant_id').notNullable();
      } else {
        table.string('tenant_id', 36).notNullable();
      }
      table.integer('organization_id').unsigned().notNullable();
      table.bigInteger('product_id').unsigned().notNullable();
      table.text('channel_code').notNullable();
      table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
      table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());

      table.foreign('organization_id').references('id').inTable('organizations').onDelete('CASCADE');
      table.foreign('product_id').references('id').inTable('products').onDelete('CASCADE');
      table.index(['tenant_id']);
      table.index(['organization_id']);
      table.index(['product_id']);
      table.index(['channel_code']);
      table.unique(['product_id', 'channel_code']);
    });

  }

  if (isPostgres) {
    await ensurePostgresPolicy(knex, 'product_channels', 'product_channels_tenant_isolation');
  }

  const hasProductTable = await knex.schema.hasTable('products');
  if (hasProductTable) {
    const productColumns = [
      { name: 'product_code', builder: (table) => table.text('product_code') },
      { name: 'category_code', builder: (table) => table.text('category_code') },
      { name: 'product_type_code', builder: (table) => table.text('product_type_code') },
      { name: 'long_description', builder: (table) => table.text('long_description') },
      { name: 'short_description', builder: (table) => table.text('short_description') },
      { name: 'unit_of_measure', builder: (table) => table.text('unit_of_measure') },
      { name: 'who_family', builder: (table) => table.text('who_family') },
      { name: 'clic', builder: (table) => table.text('clic') },
      { name: 'manufacturer_id', builder: (table) => table.bigInteger('manufacturer_id').unsigned().nullable() },
      { name: 'quality_category', builder: (table) => table.text('quality_category') },
      { name: 'metadata', builder: (table) => table.jsonb('metadata').notNullable().defaultTo('{}') },
      { name: 'created_by', builder: (table) => table.bigInteger('created_by').unsigned().nullable() },
      { name: 'updated_by', builder: (table) => table.bigInteger('updated_by').unsigned().nullable() },
      { name: 'dosage', builder: (table) => table.text('dosage') },
      { name: 'pharmaceutical_form', builder: (table) => table.text('pharmaceutical_form') },
      { name: 'barcode', builder: (table) => table.text('barcode') },
      { name: 'gtin', builder: (table) => table.text('gtin') },
      { name: 'batch_tracking', builder: (table) => table.boolean('batch_tracking').notNullable().defaultTo(false) },
      { name: 'expiry_tracking', builder: (table) => table.boolean('expiry_tracking').notNullable().defaultTo(false) },
      { name: 'cold_chain_required', builder: (table) => table.boolean('cold_chain_required').notNullable().defaultTo(false) },
      { name: 'narcotic_controlled', builder: (table) => table.boolean('narcotic_controlled').notNullable().defaultTo(false) },
      { name: 'min_stock_level', builder: (table) => table.integer('min_stock_level').notNullable().defaultTo(0) },
      { name: 'max_stock_level', builder: (table) => table.integer('max_stock_level').notNullable().defaultTo(0) }
    ];

    for (const column of productColumns) {
      const exists = await knex.schema.hasColumn('products', column.name);
      if (!exists) {
        await knex.schema.alterTable('products', column.builder);
      }
    }

    await knex('products')
      .whereNull('product_code')
      .whereNotNull('sku')
      .update({ product_code: knex.ref('sku') });
    await knex('products')
      .whereNull('short_description')
      .whereNotNull('name')
      .update({ short_description: knex.ref('name') });
    await knex('products')
      .whereNull('long_description')
      .whereNotNull('description')
      .update({ long_description: knex.ref('description') });
    await knex('products')
      .whereNull('unit_of_measure')
      .whereNotNull('unit')
      .update({ unit_of_measure: knex.ref('unit') });
    await knex('products')
      .where('min_stock_level', 0)
      .whereNotNull('reorder_level')
      .update({ min_stock_level: knex.ref('reorder_level') });

    if (isPostgres) {
      await ensurePostgresForeignKey(knex, 'products', 'products_manufacturer_id_foreign', 'manufacturer_id', 'manufacturers', 'id', 'SET NULL');
      await ensurePostgresForeignKey(knex, 'products', 'products_created_by_foreign', 'created_by', 'users', 'id', 'SET NULL');
      await ensurePostgresForeignKey(knex, 'products', 'products_updated_by_foreign', 'updated_by', 'users', 'id', 'SET NULL');
    }

    await knex.raw(`CREATE INDEX IF NOT EXISTS products_product_code_idx ON products(product_code)`);
    await knex.raw(`CREATE INDEX IF NOT EXISTS products_category_code_idx ON products(category_code)`);
    await knex.raw(`CREATE INDEX IF NOT EXISTS products_product_type_code_idx ON products(product_type_code)`);
    await knex.raw(`CREATE INDEX IF NOT EXISTS products_manufacturer_id_idx ON products(manufacturer_id)`);
    await knex.raw(`CREATE INDEX IF NOT EXISTS products_who_family_idx ON products(who_family)`);
  }
};

exports.down = async function (knex) {
  const isPostgres = knex.client.config.client === 'pg' || knex.client.config.client === 'postgresql';

  if (isPostgres) {
    await knex.raw(`ALTER TABLE products DROP CONSTRAINT IF EXISTS products_updated_by_foreign`);
    await knex.raw(`ALTER TABLE products DROP CONSTRAINT IF EXISTS products_created_by_foreign`);
    await knex.raw(`ALTER TABLE products DROP CONSTRAINT IF EXISTS products_manufacturer_id_foreign`);
    await knex.raw(`DROP POLICY IF EXISTS product_channels_tenant_isolation ON product_channels`);
    await knex.raw(`DROP POLICY IF EXISTS product_service_capabilities_tenant_isolation ON product_service_capabilities`);
    await knex.raw(`DROP POLICY IF EXISTS manufacturers_tenant_isolation ON manufacturers`);
  }

  await knex.schema.dropTableIfExists('product_channels');
  await knex.schema.dropTableIfExists('product_service_capabilities');
  await knex.schema.dropTableIfExists('manufacturers');

  const columnsToRemove = [
    'product_code', 'category_code', 'product_type_code', 'long_description', 'short_description',
    'unit_of_measure', 'who_family', 'clic', 'manufacturer_id', 'quality_category', 'metadata',
    'created_by', 'updated_by', 'dosage', 'pharmaceutical_form', 'barcode', 'gtin',
    'batch_tracking', 'expiry_tracking', 'cold_chain_required', 'narcotic_controlled',
    'min_stock_level', 'max_stock_level'
  ];

  for (const column of columnsToRemove) {
    const exists = await knex.schema.hasColumn('products', column);
    if (exists) {
      await knex.schema.alterTable('products', (table) => {
        table.dropColumn(column);
      });
    }
  }
};
