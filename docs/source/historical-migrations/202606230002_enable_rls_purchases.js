exports.up = async function up(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);
  if (!isPostgres) return;

  await knex.raw(`ALTER TABLE "purchases" ENABLE ROW LEVEL SECURITY`);

  try {
    await knex.raw(`CREATE POLICY tenant_policy ON "purchases" USING (tenant_id = current_setting('app.tenant_id')::uuid)`);
  } catch (err) {
    // code 42710 = duplicate_object (policy already exists)
    if (err && err.code === '42710') {
      // ignore: policy already exists
    } else {
      throw err;
    }
  }
};

exports.down = async function down(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);
  if (!isPostgres) return;

  await knex.raw(`DROP POLICY IF EXISTS tenant_policy ON "purchases"`);
  await knex.raw(`ALTER TABLE "purchases" DISABLE ROW LEVEL SECURITY`);
};
