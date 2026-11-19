const isPostgres = (knex) => ['pg', 'postgresql'].includes(knex.client.config.client);

exports.up = async function up(knex) {
  if (!(await knex.schema.hasTable('sync_history'))) return;

  if (!(await knex.schema.hasColumn('sync_history', 'organization_id'))) {
    await knex.schema.alterTable('sync_history', (table) => table.integer('organization_id').unsigned().nullable());
  }
  if (!(await knex.schema.hasColumn('sync_history', 'tenant_id'))) {
    await knex.schema.alterTable('sync_history', (table) => {
      if (isPostgres(knex)) table.uuid('tenant_id').nullable();
      else table.string('tenant_id', 36).nullable();
    });
  }

  // Preserve existing history by deriving its scope from the corresponding
  // operation log. Legacy rows without a matching log remain explicitly
  // unscoped and are excluded from tenant-facing reads.
  await knex('sync_history')
    .whereNull('organization_id')
    .whereIn('operation_id', knex('sync_logs').select('operation_id'))
    .update({
      organization_id: knex('sync_logs').select('organization_id')
        .whereRaw('sync_logs.operation_id = sync_history.operation_id').limit(1)
    });
  await knex('sync_history')
    .whereNull('tenant_id')
    .whereNotNull('organization_id')
    .update({
      tenant_id: knex('organizations').select('tenant_id')
        .whereRaw('organizations.id = sync_history.organization_id').limit(1)
    });

  if (isPostgres(knex)) {
    await knex.raw('CREATE INDEX IF NOT EXISTS sync_history_tenant_org_created_idx ON sync_history (tenant_id, organization_id, created_at DESC)');
  } else {
    await knex.schema.alterTable('sync_history', (table) => {
      table.index(['tenant_id', 'organization_id', 'created_at'], 'sync_history_tenant_org_created_idx');
    });
  }
};

exports.down = async function down(knex) {
  if (!(await knex.schema.hasTable('sync_history'))) return;
  await knex.raw('DROP INDEX IF EXISTS sync_history_tenant_org_created_idx');
  await knex.schema.alterTable('sync_history', (table) => {
    table.dropColumn('tenant_id');
    table.dropColumn('organization_id');
  });
};
