const PERMISSIONS = [
  ['auth:read', 'Consulter son identité et ses sessions'],
  ['users:read', 'Consulter les utilisateurs du tenant'],
  ['users:create', 'Créer des utilisateurs et attribuer des rôles'],
  ['stock:read', 'Consulter le catalogue et les mouvements de stock'],
  ['stock:create', 'Créer des produits et mouvements de stock'],
];

const ROLES = [
  ['ORG_ADMIN', 'Administrateur du tenant'],
  ['STOCK_MANAGER', 'Gestionnaire de stock'],
  ['STOCK_VIEWER', 'Lecteur de stock'],
];

const ROLE_PERMISSIONS = [
  ...PERMISSIONS.map(([permission]) => ['ORG_ADMIN', permission]),
  ['STOCK_MANAGER', 'auth:read'],
  ['STOCK_MANAGER', 'stock:read'],
  ['STOCK_MANAGER', 'stock:create'],
  ['STOCK_VIEWER', 'auth:read'],
  ['STOCK_VIEWER', 'stock:read'],
];

exports.up = async function up(knex) {
  await knex.schema.createTable('permissions', (table) => {
    table.string('code', 100).primary();
    table.string('description', 240).notNullable();
  });

  await knex.schema.createTable('roles', (table) => {
    table.string('code', 80).primary();
    table.string('name', 160).notNullable();
    table.string('description', 240).notNullable();
  });

  await knex.schema.createTable('role_permissions', (table) => {
    table.string('role_code', 80).notNullable()
      .references('code').inTable('roles').onDelete('CASCADE');
    table.string('permission_code', 100).notNullable()
      .references('code').inTable('permissions').onDelete('CASCADE');
    table.primary(['role_code', 'permission_code']);
  });

  await knex.schema.createTable('user_roles', (table) => {
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('user_id').notNullable();
    table.string('role_code', 80).notNullable()
      .references('code').inTable('roles').onDelete('RESTRICT');
    table.uuid('assigned_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.primary(['tenant_id', 'user_id', 'role_code']);
    table.foreign(['tenant_id', 'user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('CASCADE');
    table.foreign(['tenant_id', 'assigned_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.index(['tenant_id', 'role_code'], 'user_roles_tenant_role_idx');
  });

  await knex.schema.createTable('auth_sessions', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.uuid('user_id').notNullable();
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.timestamp('revoked_at', { useTz: true }).nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'auth_sessions_tenant_id_id_unique');
    table.foreign(['tenant_id', 'user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('CASCADE');
    table.index(['tenant_id', 'user_id', 'expires_at'], 'auth_sessions_tenant_user_expiry_idx');
  });

  await knex.schema.createTable('refresh_tokens', (table) => {
    table.uuid('id').primary();
    table.uuid('tenant_id').notNullable();
    table.uuid('session_id').notNullable();
    table.string('token_hash', 64).notNullable().unique();
    table.timestamp('expires_at', { useTz: true }).notNullable();
    table.timestamp('revoked_at', { useTz: true }).nullable();
    table.uuid('replaced_by_id').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'refresh_tokens_tenant_id_id_unique');
    table.foreign(['tenant_id', 'session_id'])
      .references(['tenant_id', 'id']).inTable('auth_sessions').onDelete('CASCADE');
    table.index(['tenant_id', 'session_id', 'expires_at'], 'refresh_tokens_tenant_session_expiry_idx');
  });

  await knex('permissions').insert(PERMISSIONS.map(([code, description]) => ({ code, description })));
  await knex('roles').insert(ROLES.map(([code, name]) => ({
    code,
    name,
    description: name,
  })));
  await knex('role_permissions').insert(ROLE_PERMISSIONS.map(([role_code, permission_code]) => ({
    role_code,
    permission_code,
  })));

  for (const table of ['user_roles', 'auth_sessions', 'refresh_tokens']) {
    await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', [table]);
    await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', [table]);
    await knex.raw(
      "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
      [`${table}_tenant_isolation`, table],
    );
  }
};

exports.down = async function down(knex) {
  for (const table of ['refresh_tokens', 'auth_sessions', 'user_roles', 'role_permissions', 'roles', 'permissions']) {
    await knex.schema.dropTableIfExists(table);
  }
};
