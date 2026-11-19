'use strict';

const PERMISSIONS = [
  ['workflow:assign', 'Affecter ou réaffecter un responsable de workflow'],
  ['workflow:delegate', 'Déléguer une affectation de workflow active'],
];

exports.up = async function up(knex) {
  await knex.schema.createTable('workflow_assignments', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('instance_id').notNullable();
    table.integer('instance_version').notNullable();
    table.string('state', 40).notNullable();
    table.uuid('assignee_user_id').notNullable();
    table.uuid('actor_user_id').notNullable();
    table.string('event_type', 12).notNullable();
    table.uuid('replaces_assignment_id').nullable();
    table.string('idempotency_key', 128).notNullable();
    table.text('reason').notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'workflow_assignments_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'instance_id', 'id'],
      'workflow_assignments_tenant_instance_id_unique',
    );
    table.unique(
      ['tenant_id', 'instance_id', 'instance_version', 'state', 'id'],
      'workflow_assignments_parent_scope_unique',
    );
    table.unique(
      ['tenant_id', 'instance_id', 'idempotency_key'],
      'workflow_assignments_tenant_instance_idempotency_unique',
    );
    table.foreign(['tenant_id', 'instance_id'])
      .references(['tenant_id', 'id']).inTable('workflow_instances').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'assignee_user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'actor_user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.foreign([
      'tenant_id',
      'instance_id',
      'instance_version',
      'state',
      'replaces_assignment_id',
    ])
      .references(['tenant_id', 'instance_id', 'instance_version', 'state', 'id'])
      .inTable('workflow_assignments')
      .onDelete('RESTRICT');
    table.check('instance_version > 0', [], 'workflow_assignments_version_positive');
    table.check(
      "event_type IN ('assigned', 'delegated')",
      [],
      'workflow_assignments_event_type_valid',
    );
    table.check(
      "event_type <> 'delegated' OR replaces_assignment_id IS NOT NULL",
      [],
      'workflow_assignments_delegation_has_parent',
    );
    table.index(
      ['tenant_id', 'instance_id', 'instance_version', 'state', 'created_at'],
      'workflow_assignments_current_idx',
    );
  });
  await knex.raw(`
    CREATE UNIQUE INDEX workflow_assignments_root_unique
      ON workflow_assignments (tenant_id, instance_id, instance_version, state)
      WHERE replaces_assignment_id IS NULL
  `);
  await knex.raw(`
    CREATE UNIQUE INDEX workflow_assignments_successor_unique
      ON workflow_assignments
        (tenant_id, instance_id, instance_version, state, replaces_assignment_id)
      WHERE replaces_assignment_id IS NOT NULL
  `);

  await knex('permissions').insert(PERMISSIONS.map(([code, description]) => ({
    code,
    description,
  })));
  await knex('role_permissions').insert([
    { role_code: 'ORG_ADMIN', permission_code: 'workflow:assign' },
    { role_code: 'WORKFLOW_MANAGER', permission_code: 'workflow:assign' },
  ]);
  const delegatingRoles = await knex('role_permissions')
    .distinct('role_code')
    .where({ permission_code: 'workflow:transition' });
  if (delegatingRoles.length) {
    await knex('role_permissions').insert(delegatingRoles.map(({ role_code }) => ({
      role_code,
      permission_code: 'workflow:delegate',
    })));
  }

  await knex.raw(`
    CREATE FUNCTION reject_workflow_assignment_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'workflow_assignments are immutable'
        USING ERRCODE = '55000';
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER workflow_assignments_append_only
    BEFORE UPDATE OR DELETE ON workflow_assignments
    FOR EACH ROW EXECUTE FUNCTION reject_workflow_assignment_mutation();
  `);
  await knex.raw('ALTER TABLE workflow_assignments ENABLE ROW LEVEL SECURITY');
  await knex.raw('ALTER TABLE workflow_assignments FORCE ROW LEVEL SECURITY');
  await knex.raw(
    "CREATE POLICY workflow_assignments_tenant_isolation ON workflow_assignments USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
  );
};

exports.down = async function down(knex) {
  await knex.raw(
    'DROP TRIGGER IF EXISTS workflow_assignments_append_only ON workflow_assignments',
  );
  await knex.raw('DROP FUNCTION IF EXISTS reject_workflow_assignment_mutation()');
  await knex.schema.dropTableIfExists('workflow_assignments');
  await knex('role_permissions')
    .whereIn('permission_code', PERMISSIONS.map(([permission]) => permission))
    .del();
  await knex('permissions')
    .whereIn('code', PERMISSIONS.map(([permission]) => permission))
    .del();
};
