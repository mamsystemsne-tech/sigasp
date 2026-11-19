/**
 * Migration - 202606250001_add_programs_and_donors_rls.js
 * Ajoute l'isolation RLS PostgreSQL pour les tables métier programmes, bailleurs et subventions.
 */

exports.up = async function up(knex) {
  const isPostgres = ['pg', 'postgresql'].includes(knex.client.config.client);
  if (!isPostgres) {
    return;
  }

  const tables = [
    'funding_sources',
    'implementing_partners',
    'programs',
    'program_activities',
    'grants',
    'grant_allocations',
    'donors',
    'donor_contacts',
    'funding_agreements',
    'grant_periods',
    'donor_reports',
    'donor_requirements'
  ];

  for (const table of tables) {
    await knex.raw(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`);
    await knex.raw(`
      CREATE POLICY ${table}_tenant_isolation ON ${table}
      FOR ALL
      USING (
        tenant_id::text = current_setting('app.tenant_id', true) OR
        organization_id::text = current_setting('app.organization_id', true)
      )
      WITH CHECK (
        tenant_id::text = current_setting('app.tenant_id', true) OR
        organization_id::text = current_setting('app.organization_id', true)
      )
    `);
  }
};

exports.down = async function down(knex) {
  const isPostgres = ['pg', 'postgresql'].includes(knex.client.config.client);
  if (!isPostgres) {
    return;
  }

  const tables = [
    'funding_sources',
    'implementing_partners',
    'programs',
    'program_activities',
    'grants',
    'grant_allocations',
    'donors',
    'donor_contacts',
    'funding_agreements',
    'grant_periods',
    'donor_reports',
    'donor_requirements'
  ];

  for (const table of tables) {
    await knex.raw(`DROP POLICY IF EXISTS ${table}_tenant_isolation ON ${table}`);
    await knex.raw(`ALTER TABLE ${table} DISABLE ROW LEVEL SECURITY`);
  }
};
