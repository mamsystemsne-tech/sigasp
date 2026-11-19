const TABLES = [
  "workflow_definitions",
  "workflow_steps",
  "workflow_transitions",
  "workflow_instances",
  "workflow_actions",
  "workflow_history",
  "workflow_assignments"
];

const PARENT_SCOPE = {
  workflow_steps: ["workflow_definitions", "definition_id"],
  workflow_transitions: ["workflow_definitions", "definition_id"],
  workflow_actions: ["workflow_instances", "instance_id"],
  workflow_history: ["workflow_instances", "instance_id"],
  workflow_assignments: ["workflow_instances", "instance_id"]
};

const isPostgres = (knex) => ["pg", "postgresql"].includes(knex.client.config.client);

async function addScopeColumns(knex, tableName) {
  const hasTenantId = await knex.schema.hasColumn(tableName, "tenant_id");
  const hasOrganizationId = await knex.schema.hasColumn(tableName, "organization_id");

  if (!hasTenantId || !hasOrganizationId) {
    await knex.schema.alterTable(tableName, (table) => {
      if (!hasTenantId) {
        const column = isPostgres(knex) ? table.uuid("tenant_id") : table.string("tenant_id", 36);
        column.nullable();
      }
      if (!hasOrganizationId) table.integer("organization_id").nullable();
    });
  }
}

async function fillFromCreator(knex) {
  if (isPostgres(knex)) {
    await knex.raw(`
      UPDATE workflow_definitions AS definition
      SET tenant_id = COALESCE(definition.tenant_id, actor.tenant_id),
          organization_id = COALESCE(definition.organization_id, actor.organization_id)
      FROM users AS actor
      WHERE definition.created_by = actor.id
        AND (definition.tenant_id IS NULL OR definition.organization_id IS NULL)
    `);
    return;
  }

  await knex.raw(`
    UPDATE workflow_definitions
    SET tenant_id = COALESCE(tenant_id, (SELECT tenant_id FROM users WHERE users.id = workflow_definitions.created_by)),
        organization_id = COALESCE(organization_id, (SELECT organization_id FROM users WHERE users.id = workflow_definitions.created_by))
    WHERE tenant_id IS NULL OR organization_id IS NULL
  `);
}

async function fillFromParent(knex, childTable, parentTable, foreignKey) {
  if (isPostgres(knex)) {
    await knex.raw(`
      UPDATE ?? AS child
      SET tenant_id = COALESCE(child.tenant_id, parent.tenant_id),
          organization_id = COALESCE(child.organization_id, parent.organization_id)
      FROM ?? AS parent
      WHERE child.?? = parent.id
        AND (child.tenant_id IS NULL OR child.organization_id IS NULL)
    `, [childTable, parentTable, foreignKey]);
    return;
  }

  await knex.raw(`
    UPDATE "${childTable}"
    SET tenant_id = COALESCE(tenant_id, (SELECT tenant_id FROM "${parentTable}" WHERE "${parentTable}".id = "${childTable}"."${foreignKey}")),
        organization_id = COALESCE(organization_id, (SELECT organization_id FROM "${parentTable}" WHERE "${parentTable}".id = "${childTable}"."${foreignKey}"))
    WHERE tenant_id IS NULL OR organization_id IS NULL
  `);
}

async function assertNoScopeMismatch(knex) {
  const creatorMismatch = await knex("workflow_definitions as definition")
    .join("users as actor", "definition.created_by", "actor.id")
    .whereNotNull("definition.created_by")
    .where(function whereMismatch() {
      this.whereRaw("CAST(definition.tenant_id AS TEXT) <> CAST(actor.tenant_id AS TEXT)")
        .orWhereNull("actor.tenant_id")
        .orWhereNull("actor.organization_id")
        .orWhereRaw("definition.organization_id <> actor.organization_id");
    })
    .count({ count: "definition.id" })
    .first();

  if (Number(creatorMismatch?.count || 0) > 0) {
    throw new Error("Workflow migration stopped: existing definition owners conflict with the stored tenant/organization scope.");
  }

  const instanceMismatch = await knex("workflow_instances as instance")
    .join("workflow_definitions as definition", "instance.definition_id", "definition.id")
    .where(function whereMismatch() {
      this.whereRaw("CAST(instance.tenant_id AS TEXT) <> CAST(definition.tenant_id AS TEXT)")
        .orWhereRaw("instance.organization_id <> definition.organization_id");
    })
    .count({ count: "instance.id" })
    .first();

  if (Number(instanceMismatch?.count || 0) > 0) {
    throw new Error("Workflow migration stopped: existing instances conflict with their definition tenant/organization scope.");
  }

  const instanceCreatorMismatch = await knex("workflow_instances as instance")
    .join("users as actor", "instance.created_by", "actor.id")
    .whereNotNull("instance.created_by")
    .where(function whereMismatch() {
      this.whereRaw("CAST(instance.tenant_id AS TEXT) <> CAST(actor.tenant_id AS TEXT)")
        .orWhereNull("actor.tenant_id")
        .orWhereNull("actor.organization_id")
        .orWhereRaw("instance.organization_id <> actor.organization_id");
    })
    .count({ count: "instance.id" })
    .first();

  if (Number(instanceCreatorMismatch?.count || 0) > 0) {
    throw new Error("Workflow migration stopped: existing instance owners conflict with the stored tenant/organization scope.");
  }
}

async function assertParentsMatch(knex) {
  for (const [childTable, [parentTable, foreignKey]] of Object.entries(PARENT_SCOPE)) {
    const mismatch = await knex(`${childTable} as child`)
      .join(`${parentTable} as parent`, `child.${foreignKey}`, "parent.id")
      .where(function whereMismatch() {
        this.whereRaw("CAST(child.tenant_id AS TEXT) <> CAST(parent.tenant_id AS TEXT)")
          .orWhereRaw("child.organization_id <> parent.organization_id");
      })
      .count({ count: "child.id" })
      .first();
    if (Number(mismatch?.count || 0) > 0) {
      throw new Error(`Workflow migration stopped: ${childTable} rows conflict with their parent scope.`);
    }
  }
}

async function assertOrganizationsMatch(knex) {
  for (const tableName of TABLES) {
    const mismatch = await knex(`${tableName} as scoped`)
      .leftJoin("organizations as organization", "scoped.organization_id", "organization.id")
      .where(function whereMismatch() {
        this.whereNull("organization.id")
          .orWhereRaw("CAST(scoped.tenant_id AS TEXT) <> CAST(organization.tenant_id AS TEXT)");
      })
      .count({ count: "scoped.id" })
      .first();
    if (Number(mismatch?.count || 0) > 0) {
      throw new Error(`Workflow migration stopped: ${tableName} rows do not match an organization tenant.`);
    }
  }
}

exports.up = async function up(knex) {
  for (const tableName of TABLES) {
    if (!(await knex.schema.hasTable(tableName))) {
      throw new Error(`Workflow migration stopped: required table ${tableName} is missing.`);
    }
    await addScopeColumns(knex, tableName);
  }

  if (!(await knex.schema.hasColumn("workflow_steps", "meta"))) {
    await knex.schema.alterTable("workflow_steps", (table) => {
      const column = isPostgres(knex) ? table.jsonb("meta") : table.json("meta");
      column.notNullable().defaultTo("{}");
    });
  }

  await fillFromCreator(knex);
  await fillFromParent(knex, "workflow_steps", "workflow_definitions", "definition_id");
  await fillFromParent(knex, "workflow_transitions", "workflow_definitions", "definition_id");
  await fillFromParent(knex, "workflow_instances", "workflow_definitions", "definition_id");
  await assertNoScopeMismatch(knex);
  await fillFromParent(knex, "workflow_actions", "workflow_instances", "instance_id");
  await fillFromParent(knex, "workflow_history", "workflow_instances", "instance_id");
  await fillFromParent(knex, "workflow_assignments", "workflow_instances", "instance_id");
  await assertParentsMatch(knex);
  await assertOrganizationsMatch(knex);

  for (const tableName of TABLES) {
    const [{ count }] = await knex(tableName)
      .where(function missingScope() {
        this.whereNull("tenant_id").orWhereNull("organization_id");
      })
      .count({ count: "id" });

    if (Number(count) > 0) {
      throw new Error(`Workflow migration stopped: ${tableName} contains rows without a provable tenant/organization owner.`);
    }
  }

  if (!isPostgres(knex)) return;

  for (const tableName of TABLES) {
    await knex.schema.alterTable(tableName, (table) => {
      table.uuid("tenant_id").notNullable().alter();
      table.integer("organization_id").notNullable().alter();
    });

    const policyName = `${tableName}_tenant_isolation`;
    await knex.raw(`ALTER TABLE ?? ENABLE ROW LEVEL SECURITY`, [tableName]);
    await knex.raw(`ALTER TABLE ?? FORCE ROW LEVEL SECURITY`, [tableName]);
    await knex.raw(`DROP POLICY IF EXISTS ?? ON ??`, [policyName, tableName]);
    await knex.raw(`
      CREATE POLICY "${policyName}" ON "${tableName}"
      FOR ALL
      USING (
        tenant_id::text = current_setting('app.tenant_id', true)
        AND organization_id::text = current_setting('app.organization_id', true)
      )
      WITH CHECK (
        tenant_id::text = current_setting('app.tenant_id', true)
        AND organization_id::text = current_setting('app.organization_id', true)
      )
    `);
  }
};

exports.down = async function down() {
  // Forward-only security hardening. Removing RLS would re-open cross-tenant access;
  // retain both policies and backfilled scope if the application release is rolled back.
};
