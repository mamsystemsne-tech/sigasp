exports.up = async function up(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);
  if (!isPostgres || !(await knex.schema.hasTable("users")) || !(await knex.schema.hasColumn("users", "email"))) {
    return;
  }

  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_catalog.pg_policy p
        JOIN pg_catalog.pg_class c ON p.polrelid = c.oid
        JOIN pg_catalog.pg_namespace n ON c.relnamespace = n.oid
        WHERE p.polname = 'users_auth_email_lookup'
          AND c.relname = 'users'
          AND n.nspname = current_schema()
      ) THEN
        CREATE POLICY users_auth_email_lookup ON users
        FOR SELECT
        USING (
          NULLIF(current_setting('app.auth_email', true), '') IS NOT NULL
          AND lower(email) = lower(current_setting('app.auth_email', true))
        );
      END IF;
    END$$;
  `);
};

exports.down = async function down(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);
  if (!isPostgres || !(await knex.schema.hasTable("users"))) {
    return;
  }

  await knex.raw("DROP POLICY IF EXISTS users_auth_email_lookup ON users");
};
