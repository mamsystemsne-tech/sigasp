exports.up = async function up(knex) {
  if (!["pg", "postgresql"].includes(knex.client.config.client)) return;

  const appPassword = process.env.APP_DB_PASSWORD;
  if (!appPassword || Buffer.byteLength(appPassword, "utf8") < 32) {
    throw new Error("APP_DB_PASSWORD must contain at least 32 bytes before the app-role migration can run.");
  }

  await knex.raw(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sigasp_app') THEN
        CREATE ROLE sigasp_app NOLOGIN NOBYPASSRLS;
      END IF;
    END $$;
  `);

  const credential = await knex
    .select(knex.raw("quote_literal(?) AS quoted_password", [appPassword]))
    .first();
  if (!credential?.quoted_password) {
    throw new Error("PostgreSQL did not return a safely quoted application-role credential.");
  }

  const database = await knex.raw("SELECT current_database() AS name");
  const databaseName = database.rows?.[0]?.name;
  if (!databaseName) {
    throw new Error("PostgreSQL did not return the current database name.");
  }

  await knex.raw(`
    ALTER ROLE sigasp_app
      WITH LOGIN
      NOSUPERUSER
      NOCREATEDB
      NOCREATEROLE
      NOINHERIT
      NOREPLICATION
      NOBYPASSRLS
      PASSWORD ${credential.quoted_password}
  `);

  await knex.raw("GRANT CONNECT ON DATABASE ?? TO sigasp_app", [databaseName]);
  await knex.raw(`
    GRANT USAGE ON SCHEMA public TO sigasp_app;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO sigasp_app;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO sigasp_app;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO sigasp_app;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public
      GRANT USAGE, SELECT ON SEQUENCES TO sigasp_app;
  `);
};

exports.down = async function down() {
  throw new Error("Application database credentials are not rolled back; deploy a forward migration instead.");
};
