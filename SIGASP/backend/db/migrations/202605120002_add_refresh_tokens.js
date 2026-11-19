exports.up = async function (knex) {
  await knex.schema.createTable('refresh_tokens', (table) => {
    table.increments('id').primary();
    table.integer('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    table.string('token_hash', 64).notNullable().unique();
    table.jsonb('device_info').defaultTo('{}');
    table.timestamp('expires_at').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('last_used_at').defaultTo(knex.fn.now());
    table.boolean('revoked').defaultTo(false);
    table.timestamp('revoked_at');
    table.uuid('tenant_id');
    table.integer('organization_id');

    // Index pour les performances
    table.index(['user_id', 'revoked', 'expires_at']);
    table.index('token_hash');
    table.index('expires_at');
  });

  // Vérifier si on utilise PostgreSQL (RLS n'est supporté que par PostgreSQL)
  const isPostgres = knex.client.config.client === 'pg' || knex.client.config.client === 'postgresql';

  if (isPostgres) {
    // Activer RLS sur la table des refresh tokens
    await knex.raw(`ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY`);

    // Politique RLS pour les refresh tokens
    await knex.raw(`
      CREATE POLICY refresh_tokens_tenant_isolation ON refresh_tokens
      FOR ALL USING (
        tenant_id::text = current_setting('app.tenant_id', true) OR
        organization_id::text = current_setting('app.organization_id', true)
      )
    `);
  }

  // Peupler les colonnes tenant_id et organization_id depuis la table users
  await knex.raw(`
    UPDATE refresh_tokens
    SET tenant_id = users.tenant_id,
        organization_id = users.organization_id
    FROM users
    WHERE refresh_tokens.user_id = users.id
  `);
};

exports.down = async function (knex) {
  // Vérifier si on utilise PostgreSQL (RLS n'est supporté que par PostgreSQL)
  const isPostgres = knex.client.config.client === 'pg' || knex.client.config.client === 'postgresql';

  if (isPostgres) {
    await knex.raw(`DROP POLICY IF EXISTS refresh_tokens_tenant_isolation ON refresh_tokens`);
    await knex.raw(`ALTER TABLE refresh_tokens DISABLE ROW LEVEL SECURITY`);
  }
  await knex.schema.dropTable('refresh_tokens');
};