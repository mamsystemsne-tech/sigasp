async function hasRefreshTokens(knex) {
  return knex.schema.hasTable('refresh_tokens');
}

exports.up = async function (knex) {
  if (!(await hasRefreshTokens(knex))) {
    return;
  }

  const isPostgres = ['pg', 'postgresql'].includes(knex.client.config.client);
  if (!isPostgres) {
    return;
  }

  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_policy p
        JOIN pg_catalog.pg_class c ON p.polrelid = c.oid
        WHERE p.polname = 'refresh_tokens_token_hash_policy' AND c.relname = 'refresh_tokens'
      ) THEN
        CREATE POLICY refresh_tokens_token_hash_policy
        ON refresh_tokens
        FOR ALL
        USING (
          token_hash = current_setting('app.refresh_token_hash', true)
          OR (
            current_setting('app.tenant_id', true) <> ''
            AND current_setting('app.organization_id', true) <> ''
            AND tenant_id::text = current_setting('app.tenant_id', true)
            AND organization_id::text = current_setting('app.organization_id', true)
          )
        )
        WITH CHECK (
          token_hash = current_setting('app.refresh_token_hash', true)
          OR (
            current_setting('app.tenant_id', true) <> ''
            AND current_setting('app.organization_id', true) <> ''
            AND tenant_id::text = current_setting('app.tenant_id', true)
            AND organization_id::text = current_setting('app.organization_id', true)
          )
        );
      END IF;
    END$$;
  `);
};

exports.down = async function (knex) {
  const isPostgres = ['pg', 'postgresql'].includes(knex.client.config.client);
  if (!isPostgres) {
    return;
  }

  await knex.raw(`DROP POLICY IF EXISTS refresh_tokens_token_hash_policy ON refresh_tokens`);
};
