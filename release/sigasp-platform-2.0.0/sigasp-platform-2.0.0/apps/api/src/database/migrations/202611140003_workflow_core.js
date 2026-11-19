const PERMISSIONS = [
  ['workflow:read', 'Consulter les définitions et instances de workflow'],
  ['workflow:create', 'Créer les définitions et instances de workflow'],
  ['workflow:transition', 'Faire progresser les instances de workflow'],
  ['workflow:approve', 'Approuver ou rejeter une instance de workflow'],
];

exports.up = async function up(knex) {
  await knex.schema.createTable('workflow_definitions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable()
      .references('id').inTable('tenants').onDelete('RESTRICT');
    table.string('code', 80).notNullable();
    table.string('name', 180).notNullable();
    table.string('subject_type', 80).notNullable();
    table.string('initial_state', 40).notNullable();
    table.uuid('created_by').nullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'workflow_definitions_tenant_id_id_unique');
    table.unique(['tenant_id', 'code'], 'workflow_definitions_tenant_code_unique');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
  });

  await knex.schema.createTable('workflow_transitions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('definition_id').notNullable();
    table.string('from_state', 40).notNullable();
    table.string('to_state', 40).notNullable();
    table.string('required_permission', 100).notNullable()
      .references('code').inTable('permissions').onDelete('RESTRICT');
    table.boolean('requires_different_actor').notNullable().defaultTo(true);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'workflow_transitions_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'definition_id', 'from_state', 'to_state'],
      'workflow_transitions_tenant_edge_unique',
    );
    table.foreign(['tenant_id', 'definition_id'])
      .references(['tenant_id', 'id']).inTable('workflow_definitions').onDelete('RESTRICT');
    table.check('from_state <> to_state', [], 'workflow_transitions_states_differ');
  });

  await knex.schema.createTable('workflow_instances', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('definition_id').notNullable();
    table.string('subject_type', 80).notNullable();
    table.uuid('subject_id').notNullable();
    table.string('state', 40).notNullable();
    table.string('idempotency_key', 128).notNullable();
    table.jsonb('metadata').notNullable().defaultTo('{}');
    table.uuid('created_by').nullable();
    table.integer('version').notNullable().defaultTo(1);
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'workflow_instances_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'definition_id', 'id'],
      'workflow_instances_tenant_definition_id_unique',
    );
    table.unique(
      ['tenant_id', 'idempotency_key'],
      'workflow_instances_tenant_idempotency_unique',
    );
    table.unique(
      ['tenant_id', 'definition_id', 'subject_type', 'subject_id'],
      'workflow_instances_tenant_subject_unique',
    );
    table.foreign(['tenant_id', 'definition_id'])
      .references(['tenant_id', 'id']).inTable('workflow_definitions').onDelete('RESTRICT');
    table.foreign(['tenant_id', 'created_by'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
    table.index(
      ['tenant_id', 'subject_type', 'subject_id'],
      'workflow_instances_tenant_subject_idx',
    );
  });

  await knex.schema.createTable('workflow_actions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('tenant_id').notNullable();
    table.uuid('instance_id').notNullable();
    table.uuid('definition_id').notNullable();
    table.string('from_state', 40).notNullable();
    table.string('to_state', 40).notNullable();
    table.uuid('actor_user_id').nullable();
    table.string('idempotency_key', 128).notNullable();
    table.text('reason').notNullable();
    table.jsonb('metadata').notNullable().defaultTo('{}');
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.unique(['tenant_id', 'id'], 'workflow_actions_tenant_id_id_unique');
    table.unique(
      ['tenant_id', 'instance_id', 'idempotency_key'],
      'workflow_actions_tenant_instance_idempotency_unique',
    );
    table.foreign(['tenant_id', 'instance_id', 'definition_id'])
      .references(['tenant_id', 'id', 'definition_id'])
      .inTable('workflow_instances')
      .onDelete('RESTRICT');
    table.foreign(['tenant_id', 'definition_id', 'from_state', 'to_state'])
      .references(['tenant_id', 'definition_id', 'from_state', 'to_state'])
      .inTable('workflow_transitions')
      .onDelete('RESTRICT');
    table.foreign(['tenant_id', 'actor_user_id'])
      .references(['tenant_id', 'id']).inTable('users').onDelete('RESTRICT');
  });

  await knex('permissions').insert(PERMISSIONS.map(([code, description]) => ({
    code,
    description,
  })));
  await knex('roles').insert({
    code: 'WORKFLOW_MANAGER',
    name: 'Gestionnaire de workflow',
    description: 'Crée et fait progresser les workflows autorisés',
  });
  await knex('role_permissions').insert([
    ...PERMISSIONS.map(([permission]) => ({
      role_code: 'ORG_ADMIN',
      permission_code: permission,
    })),
    ...PERMISSIONS.map(([permission]) => ({
      role_code: 'WORKFLOW_MANAGER',
      permission_code: permission,
    })),
    ...['workflow:read', 'workflow:transition', 'workflow:approve'].map((permission) => ({
      role_code: 'STOCK_MANAGER',
      permission_code: permission,
    })),
  ]);

  await knex.raw(`
    CREATE FUNCTION reject_workflow_definition_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'workflow definitions are immutable'
        USING ERRCODE = '55000';
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER workflow_definitions_immutable
    BEFORE UPDATE OR DELETE ON workflow_definitions
    FOR EACH ROW EXECUTE FUNCTION reject_workflow_definition_mutation();
  `);
  await knex.raw(`
    CREATE TRIGGER workflow_transitions_immutable
    BEFORE UPDATE OR DELETE ON workflow_transitions
    FOR EACH ROW EXECUTE FUNCTION reject_workflow_definition_mutation();
  `);
  await knex.raw(`
    CREATE FUNCTION enforce_workflow_instance_update() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      IF TG_OP = 'DELETE'
        OR (NEW.tenant_id, NEW.id, NEW.definition_id, NEW.subject_type,
          NEW.subject_id, NEW.idempotency_key, NEW.created_by, NEW.created_at)
          IS DISTINCT FROM
          (OLD.tenant_id, OLD.id, OLD.definition_id, OLD.subject_type,
          OLD.subject_id, OLD.idempotency_key, OLD.created_by, OLD.created_at)
        OR NEW.version <> OLD.version + 1 THEN
        RAISE EXCEPTION 'invalid workflow instance mutation'
          USING ERRCODE = '55000';
      END IF;
      RETURN NEW;
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER workflow_instances_state_guard
    BEFORE UPDATE OR DELETE ON workflow_instances
    FOR EACH ROW EXECUTE FUNCTION enforce_workflow_instance_update();
  `);
  await knex.raw(`
    CREATE FUNCTION reject_workflow_action_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'workflow_actions are immutable'
        USING ERRCODE = '55000';
    END;
    $$;
  `);
  await knex.raw(`
    CREATE TRIGGER workflow_actions_append_only
    BEFORE UPDATE OR DELETE ON workflow_actions
    FOR EACH ROW EXECUTE FUNCTION reject_workflow_action_mutation();
  `);

  for (const table of [
    'workflow_definitions',
    'workflow_transitions',
    'workflow_instances',
    'workflow_actions',
  ]) {
    await knex.raw('ALTER TABLE ?? ENABLE ROW LEVEL SECURITY', [table]);
    await knex.raw('ALTER TABLE ?? FORCE ROW LEVEL SECURITY', [table]);
    await knex.raw(
      "CREATE POLICY ?? ON ?? USING (tenant_id::text = current_setting('app.tenant_id', true)) WITH CHECK (tenant_id::text = current_setting('app.tenant_id', true))",
      [`${table}_tenant_isolation`, table],
    );
  }
};

exports.down = async function down(knex) {
  await knex.raw('DROP TRIGGER IF EXISTS workflow_actions_append_only ON workflow_actions');
  await knex.raw('DROP TRIGGER IF EXISTS workflow_instances_state_guard ON workflow_instances');
  await knex.raw('DROP TRIGGER IF EXISTS workflow_transitions_immutable ON workflow_transitions');
  await knex.raw('DROP TRIGGER IF EXISTS workflow_definitions_immutable ON workflow_definitions');
  await knex.raw('DROP FUNCTION IF EXISTS reject_workflow_action_mutation()');
  await knex.raw('DROP FUNCTION IF EXISTS reject_workflow_definition_mutation()');
  await knex.raw('DROP FUNCTION IF EXISTS enforce_workflow_instance_update()');
  await knex.schema.dropTableIfExists('workflow_actions');
  await knex.schema.dropTableIfExists('workflow_instances');
  await knex.schema.dropTableIfExists('workflow_transitions');
  await knex.schema.dropTableIfExists('workflow_definitions');
  await knex('role_permissions')
    .whereIn('permission_code', PERMISSIONS.map(([permission]) => permission))
    .del();
  await knex('permissions')
    .whereIn('code', PERMISSIONS.map(([permission]) => permission))
    .del();
  const tenants = await knex('tenants').select('id');
  for (const tenant of tenants) {
    await knex.raw("select set_config('app.tenant_id', ?, true)", [tenant.id]);
    await knex('user_roles')
      .where({ tenant_id: tenant.id, role_code: 'WORKFLOW_MANAGER' })
      .del();
  }
  await knex('roles').where({ code: 'WORKFLOW_MANAGER' }).del();
};
