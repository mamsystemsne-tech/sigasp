const knexFactory = require('knex');
const { randomUUID } = require('node:crypto');
const migrationConfig = require('../knexfile');
const { createKnexEnvironments, parseEnvironment } = require('../src/config/environment');
const enabled = process.env.RUN_PG_INTEGRATION === 'true';

describe.skipIf(!enabled)('PostgreSQL integration', () => {
  let migrationDb;
  let runtimeDb;

  beforeAll(async () => {
    migrationDb = knexFactory(migrationConfig.test);
    await migrationDb.migrate.latest();
    runtimeDb = knexFactory(createKnexEnvironments(parseEnvironment(process.env), 'runtime').test);
  });

  afterAll(async () => {
    if (migrationDb) await migrationDb.destroy();
    if (runtimeDb) await runtimeDb.destroy();
  });

  it('connects to PostgreSQL with the migration role', async () => {
    const result = await migrationDb.raw('select version(), current_user');
    expect(result.rows[0].version).toMatch(/PostgreSQL/);
    expect(result.rows[0].current_user).toBe(process.env.MIGRATION_DATABASE_USER);
  });

  it('keeps the runtime role restricted', async () => {
    const result = await runtimeDb.raw("select current_user, rolsuper AS superuser, rolbypassrls, has_schema_privilege(current_user, 'public', 'CREATE') AS can_create from pg_roles where rolname = current_user");
    expect(result.rows[0].current_user).toBe(process.env.DATABASE_USER);
    expect(result.rows[0].superuser).toBe(false);
    expect(result.rows[0].rolbypassrls).toBe(false);
    expect(result.rows[0].can_create).toBe(false);
  });

  it('forces tenant RLS and a tenant-context policy on every tenant-scoped table', async () => {
    const result = await migrationDb.raw(`
      SELECT c.relname,
             c.relrowsecurity AS rls_enabled,
             c.relforcerowsecurity AS rls_forced,
             EXISTS (
               SELECT 1
               FROM pg_policy p
               WHERE p.polrelid = c.oid
                 AND COALESCE(pg_get_expr(p.polqual, p.polrelid), '') LIKE '%app.tenant_id%'
                 AND COALESCE(pg_get_expr(p.polwithcheck, p.polrelid), '') LIKE '%app.tenant_id%'
             ) AS tenant_policy
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public'
        AND c.relkind IN ('r', 'p')
        AND EXISTS (
          SELECT 1
          FROM pg_attribute a
          WHERE a.attrelid = c.oid
            AND a.attname = 'tenant_id'
            AND a.attnum > 0
            AND NOT a.attisdropped
        )
      ORDER BY c.relname
    `);

    expect(result.rows.length).toBeGreaterThan(0);
    for (const table of result.rows) {
      expect(table.rls_enabled, `${table.relname} enables RLS`).toBe(true);
      expect(table.rls_forced, `${table.relname} forces RLS`).toBe(true);
      expect(table.tenant_policy, `${table.relname} checks app.tenant_id`).toBe(true);
    }
  });

  it('prevents runtime writes to tenant and authorization catalogs, migration state, and audit history', async () => {
    const forbiddenWrites = [
      runtimeDb('tenants').update({ name: 'Runtime mutation denied' }),
      runtimeDb('roles').update({ name: 'Runtime mutation denied' }),
      runtimeDb('permissions').update({ description: 'Runtime mutation denied' }),
      runtimeDb('role_permissions').update({ permission_code: 'auth:read' }),
      runtimeDb('knex_migrations').select('*'),
      runtimeDb('knex_migrations').update({ name: 'Runtime mutation denied' }),
      runtimeDb('knex_migrations_lock').select('*'),
      runtimeDb('knex_migrations_lock').update({ is_locked: 0 }),
      runtimeDb('audit_logs').update({ action: 'Runtime mutation denied' }),
      runtimeDb('audit_logs').del(),
    ];

    for (const write of forbiddenWrites) {
      await expect(write).rejects.toMatchObject({ code: '42501' });
    }
  });

  it('keeps audit logs append-only even for the migration role', async () => {
    const [tenant] = await migrationDb('tenants').insert({
      code: `AUDIT-IMMUTABLE-${randomUUID()}`,
      name: 'Audit immutability integration test',
    }).returning('id');
    const [event] = await migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenant.id]);
      return trx('audit_logs').insert({
        tenant_id: tenant.id,
        action: 'audit.test.created',
        entity_type: 'test',
        entity_id: randomUUID(),
        metadata: JSON.stringify({}),
      }).returning('id');
    });

    const mutateEvent = (operation) => migrationDb.transaction(async (trx) => {
      await trx.raw("select set_config('app.tenant_id', ?, true)", [tenant.id]);
      return operation(trx);
    });

    await expect(mutateEvent((trx) => trx('audit_logs')
      .where({ tenant_id: tenant.id, id: event.id })
      .update({ action: 'audit.test.updated' })))
      .rejects.toMatchObject({ code: '55000' });
    await expect(mutateEvent((trx) => trx('audit_logs')
      .where({ tenant_id: tenant.id, id: event.id })
      .del()))
      .rejects.toMatchObject({ code: '55000' });
    await expect(migrationDb.transaction(async (trx) => {
      await trx.raw("SET LOCAL lock_timeout = '2s'");
      return trx.raw('TRUNCATE TABLE audit_logs');
    })).rejects.toMatchObject({ code: '55000' });
  });
});
