exports.up = async function up(knex) {
  if (!["pg", "postgresql"].includes(knex.client.config.client)) return;

  for (const tableName of ["api_keys", "users"]) {
    if (!(await knex.schema.hasTable(tableName))) {
      throw new Error(`API key authentication migration stopped: required table ${tableName} is missing.`);
    }
  }

  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = current_schema() AND tablename = 'api_keys'
          AND policyname = 'api_keys_hash_lookup'
      ) THEN
        CREATE POLICY api_keys_hash_lookup ON api_keys
        FOR SELECT
        USING (
          NULLIF(current_setting('app.api_key_hash', true), '') IS NOT NULL
          AND key = current_setting('app.api_key_hash', true)
        );
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = current_schema() AND tablename = 'users'
          AND policyname = 'users_api_key_owner_lookup'
      ) THEN
        CREATE POLICY users_api_key_owner_lookup ON users
        FOR SELECT
        USING (
          NULLIF(current_setting('app.api_key_hash', true), '') IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM api_keys AS api_key
            WHERE api_key.key = current_setting('app.api_key_hash', true)
              AND api_key.user_id = users.id
              AND api_key.tenant_id = users.tenant_id
              AND api_key.organization_id = users.organization_id
          )
        );
      END IF;
    END$$;
  `);
};

exports.down = async function down(knex) {
  if (!["pg", "postgresql"].includes(knex.client.config.client)) return;
  await knex.raw("DROP POLICY IF EXISTS users_api_key_owner_lookup ON users");
  await knex.raw("DROP POLICY IF EXISTS api_keys_hash_lookup ON api_keys");
};
