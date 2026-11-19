exports.up = async function up(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);
  if (!isPostgres || !(await knex.schema.hasTable("organizations"))) {
    return;
  }

  await knex.raw("DROP POLICY IF EXISTS organizations_platform_admin_access ON organizations");
  await knex.raw(`
    CREATE POLICY organizations_platform_admin_access ON organizations
    FOR ALL
    USING (current_setting('app.is_platform_admin', true) = 'true')
    WITH CHECK (current_setting('app.is_platform_admin', true) = 'true')
  `);
};

exports.down = async function down(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);
  if (!isPostgres || !(await knex.schema.hasTable("organizations"))) {
    return;
  }

  await knex.raw("DROP POLICY IF EXISTS organizations_platform_admin_access ON organizations");
};
