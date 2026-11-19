const SCHEMAS = [
  "ref",
  "org",
  "sec",
  "procurement",
  "inventory",
  "finance",
  "audit",
  "migration"
];

const TABLES = [
  ["ref", "currency"],
  ["ref", "uom"],
  ["org", "entity"],
  ["org", "site"],
  ["sec", "app_user"],
  ["sec", "role"],
  ["sec", "user_role"],
  ["procurement", "supplier"],
  ["procurement", "purchase_request"],
  ["procurement", "purchase_request_line"],
  ["procurement", "purchase_request_supplier"],
  ["procurement", "purchase_order"],
  ["procurement", "purchase_order_line"],
  ["inventory", "item"],
  ["inventory", "warehouse"],
  ["inventory", "item_lot"],
  ["inventory", "stock_movement"],
  ["inventory", "inventory_policy"],
  ["finance", "account"],
  ["finance", "journal"],
  ["finance", "accounting_rule"],
  ["finance", "accounting_entry"],
  ["finance", "accounting_line"],
  ["finance", "analytic_axis"],
  ["audit", "event"],
  ["migration", "cutover_status"],
  ["migration", "legacy_entity_map"]
];

function isPostgres(knex) {
  return ["pg", "postgresql"].includes(knex.client.config.client);
}

function addManagedColumns(table) {
  const now = table.client.raw("CURRENT_TIMESTAMP");
  table.uuid("tenant_id").notNullable();
  table.timestamp("created_at", { useTz: true }).notNullable().defaultTo(now);
  table.timestamp("updated_at", { useTz: true }).notNullable().defaultTo(now);
  table.timestamp("deleted_at", { useTz: true }).nullable();
  table.uuid("created_by").nullable();
  table.uuid("updated_by").nullable();
  table.uuid("workflow_instance_id").nullable();
  table.integer("audit_version").notNullable().defaultTo(1);
  table.string("sync_status", 30).notNullable().defaultTo("SYNCED");
  table.integer("version").notNullable().defaultTo(1);
}

function addEntityScope(table, tableName) {
  table.uuid("entity_id").notNullable();
  table.foreign(["tenant_id", "entity_id"], `${tableName}_tenant_entity_fk`)
    .references(["tenant_id", "entity_id"])
    .inTable("org.entity")
    .onDelete("CASCADE");
  table.index(["tenant_id", "entity_id"], `${tableName}_tenant_entity_idx`);
}

async function createTable(knex, schemaName, tableName, callback) {
  const schema = knex.schema.withSchema(schemaName);
  if (await schema.hasTable(tableName)) return;
  await schema.createTable(tableName, callback);
}

async function enableTenantRls(knex, schemaName, tableName) {
  const qualified = `"${schemaName}"."${tableName}"`;
  const policyName = `${tableName}_tenant_isolation`;
  const entityScopeColumn = schemaName === "migration"
    ? null
    : schemaName === "audit"
      ? "org_entity_id"
      : "entity_id";
  const entityPredicate = entityScopeColumn
    ? `AND "${entityScopeColumn}"::text = nullif(current_setting('app.entity_id', true), '')`
    : "";
  await knex.raw(`ALTER TABLE ${qualified} ENABLE ROW LEVEL SECURITY`);
  await knex.raw(`ALTER TABLE ${qualified} FORCE ROW LEVEL SECURITY`);
  await knex.raw(`DROP POLICY IF EXISTS "${policyName}" ON ${qualified}`);
  await knex.raw(`
    CREATE POLICY "${policyName}" ON ${qualified}
    FOR ALL
    USING (
      tenant_id::text = nullif(current_setting('app.tenant_id', true), '')
      ${entityPredicate}
    )
    WITH CHECK (
      tenant_id::text = nullif(current_setting('app.tenant_id', true), '')
      ${entityPredicate}
    )
  `);
}

async function createCanonicalTables(knex) {
  await createTable(knex, "org", "entity", (table) => {
    table.uuid("entity_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    table.string("code", 50).notNullable();
    table.string("name", 255).notNullable();
    table.string("country_code", 2).nullable();
    table.boolean("active").notNullable().defaultTo(true);
    table.unique(["tenant_id", "entity_id"], "entity_tenant_id_unique");
    table.unique(["tenant_id", "code"], "entity_tenant_code_unique");
  });

  await createTable(knex, "ref", "currency", (table) => {
    addManagedColumns(table);
    addEntityScope(table, "currency");
    table.string("code", 3).notNullable();
    table.string("name", 120).notNullable();
    table.integer("precision").notNullable().defaultTo(2);
    table.boolean("is_base").notNullable().defaultTo(false);
    table.boolean("active").notNullable().defaultTo(true);
    table.primary(["tenant_id", "entity_id", "code"]);
  });

  await createTable(knex, "ref", "uom", (table) => {
    table.uuid("uom_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "uom");
    table.string("code", 30).notNullable();
    table.string("name", 120).notNullable();
    table.boolean("active").notNullable().defaultTo(true);
    table.unique(["tenant_id", "uom_id"], "uom_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "uom_id"], "uom_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "code"], "uom_entity_code_unique");
  });

  await createTable(knex, "org", "site", (table) => {
    table.uuid("site_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "site");
    table.string("code", 50).notNullable();
    table.string("name", 255).notNullable();
    table.boolean("active").notNullable().defaultTo(true);
    table.unique(["tenant_id", "site_id"], "site_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "site_id"], "site_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "code"], "site_entity_code_unique");
  });

  await createTable(knex, "sec", "app_user", (table) => {
    table.uuid("user_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "app_user");
    table.string("username", 120).notNullable();
    table.string("email", 255).notNullable();
    table.string("display_name", 255).nullable();
    table.string("password_hash", 255).notNullable();
    table.boolean("active").notNullable().defaultTo(true);
    table.unique(["tenant_id", "user_id"], "app_user_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "user_id"], "app_user_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "username"], "app_user_username_unique");
    table.unique(["tenant_id", "entity_id", "email"], "app_user_email_unique");
  });

  await createTable(knex, "sec", "role", (table) => {
    table.uuid("role_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "role");
    table.string("code", 80).notNullable();
    table.string("name", 120).notNullable();
    table.unique(["tenant_id", "role_id"], "role_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "role_id"], "role_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "code"], "role_entity_code_unique");
  });

  await createTable(knex, "sec", "user_role", (table) => {
    addManagedColumns(table);
    addEntityScope(table, "user_role");
    table.uuid("user_id").notNullable();
    table.uuid("role_id").notNullable();
    table.primary(["tenant_id", "user_id", "role_id"]);
    table.foreign(["tenant_id", "entity_id", "user_id"], "user_role_tenant_user_fk")
      .references(["tenant_id", "entity_id", "user_id"])
      .inTable("sec.app_user")
      .onDelete("CASCADE");
    table.foreign(["tenant_id", "entity_id", "role_id"], "user_role_tenant_role_fk")
      .references(["tenant_id", "entity_id", "role_id"])
      .inTable("sec.role")
      .onDelete("CASCADE");
  });

  await createTable(knex, "inventory", "item", (table) => {
    table.uuid("item_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "item");
    table.string("sku", 80).notNullable();
    table.string("name", 255).notNullable();
    table.text("description").nullable();
    table.uuid("uom_id").nullable();
    table.boolean("stockable").notNullable().defaultTo(true);
    table.boolean("active").notNullable().defaultTo(true);
    table.jsonb("metadata").notNullable().defaultTo("{}");
    table.unique(["tenant_id", "item_id"], "item_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "item_id"], "item_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "sku"], "item_entity_sku_unique");
    table.foreign(["tenant_id", "entity_id", "uom_id"], "item_uom_fk")
      .references(["tenant_id", "entity_id", "uom_id"])
      .inTable("ref.uom");
  });

  await createTable(knex, "procurement", "supplier", (table) => {
    table.uuid("supplier_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "supplier");
    table.string("code", 80).notNullable();
    table.string("name", 255).notNullable();
    table.string("email", 255).nullable();
    table.string("phone", 80).nullable();
    table.text("address").nullable();
    table.string("status", 40).notNullable().defaultTo("ACTIVE");
    table.jsonb("metadata").notNullable().defaultTo("{}");
    table.unique(["tenant_id", "supplier_id"], "supplier_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "supplier_id"], "supplier_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "code"], "supplier_entity_code_unique");
  });

  await createTable(knex, "procurement", "purchase_request", (table) => {
    table.uuid("request_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "purchase_request");
    table.string("request_no", 60).notNullable();
    table.string("title", 255).notNullable();
    table.text("description").nullable();
    table.string("status", 30).notNullable().defaultTo("DRAFT");
    table.string("priority", 30).nullable();
    table.timestamp("requested_at", { useTz: true }).notNullable().defaultTo(table.client.raw("CURRENT_TIMESTAMP"));
    table.date("required_at").nullable();
    table.string("currency_code", 3).nullable();
    table.decimal("estimated_total", 18, 2).notNullable().defaultTo(0);
    table.uuid("requester_id").nullable();
    table.unique(["tenant_id", "request_id"], "purchase_request_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "request_id"], "purchase_request_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "request_no"], "purchase_request_entity_no_unique");
    table.foreign(["tenant_id", "entity_id", "currency_code"], "purchase_request_currency_fk")
      .references(["tenant_id", "entity_id", "code"])
      .inTable("ref.currency");
    table.foreign(["tenant_id", "entity_id", "requester_id"], "purchase_request_requester_fk")
      .references(["tenant_id", "entity_id", "user_id"])
      .inTable("sec.app_user");
  });

  await createTable(knex, "procurement", "purchase_request_line", (table) => {
    table.uuid("line_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "purchase_request_line");
    table.uuid("request_id").notNullable();
    table.uuid("item_id").nullable();
    table.text("description").notNullable();
    table.decimal("quantity", 18, 4).notNullable();
    table.uuid("uom_id").nullable();
    table.decimal("estimated_unit_cost", 18, 6).nullable();
    table.foreign(["tenant_id", "entity_id", "request_id"], "purchase_request_line_request_fk")
      .references(["tenant_id", "entity_id", "request_id"])
      .inTable("procurement.purchase_request")
      .onDelete("CASCADE");
    table.foreign(["tenant_id", "entity_id", "item_id"], "purchase_request_line_item_fk")
      .references(["tenant_id", "entity_id", "item_id"])
      .inTable("inventory.item");
    table.foreign(["tenant_id", "entity_id", "uom_id"], "purchase_request_line_uom_fk")
      .references(["tenant_id", "entity_id", "uom_id"])
      .inTable("ref.uom");
  });

  await createTable(knex, "procurement", "purchase_request_supplier", (table) => {
    addManagedColumns(table);
    addEntityScope(table, "purchase_request_supplier");
    table.uuid("request_id").notNullable();
    table.uuid("supplier_id").notNullable();
    table.string("status", 30).notNullable().defaultTo("INVITED");
    table.primary(["tenant_id", "request_id", "supplier_id"]);
    table.foreign(["tenant_id", "entity_id", "request_id"], "request_supplier_request_fk")
      .references(["tenant_id", "entity_id", "request_id"])
      .inTable("procurement.purchase_request")
      .onDelete("CASCADE");
    table.foreign(["tenant_id", "entity_id", "supplier_id"], "request_supplier_supplier_fk")
      .references(["tenant_id", "entity_id", "supplier_id"])
      .inTable("procurement.supplier");
  });

  await createTable(knex, "procurement", "purchase_order", (table) => {
    table.uuid("po_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "purchase_order");
    table.string("po_no", 60).notNullable();
    table.uuid("supplier_id").notNullable();
    table.uuid("request_id").nullable();
    table.string("status", 30).notNullable().defaultTo("DRAFT");
    table.timestamp("ordered_at", { useTz: true }).nullable();
    table.date("expected_at").nullable();
    table.string("currency_code", 3).notNullable();
    table.decimal("total_amount", 18, 2).notNullable().defaultTo(0);
    table.unique(["tenant_id", "po_id"], "purchase_order_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "po_id"], "purchase_order_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "po_no"], "purchase_order_entity_no_unique");
    table.foreign(["tenant_id", "entity_id", "supplier_id"], "purchase_order_supplier_fk")
      .references(["tenant_id", "entity_id", "supplier_id"])
      .inTable("procurement.supplier");
    table.foreign(["tenant_id", "entity_id", "request_id"], "purchase_order_request_fk")
      .references(["tenant_id", "entity_id", "request_id"])
      .inTable("procurement.purchase_request");
    table.foreign(["tenant_id", "entity_id", "currency_code"], "purchase_order_currency_fk")
      .references(["tenant_id", "entity_id", "code"])
      .inTable("ref.currency");
  });

  await createTable(knex, "procurement", "purchase_order_line", (table) => {
    table.uuid("line_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "purchase_order_line");
    table.uuid("po_id").notNullable();
    table.uuid("item_id").nullable();
    table.text("description").notNullable();
    table.decimal("quantity", 18, 4).notNullable();
    table.decimal("unit_price", 18, 6).notNullable();
    table.decimal("line_total", 18, 2).notNullable();
    table.foreign(["tenant_id", "entity_id", "po_id"], "purchase_order_line_order_fk")
      .references(["tenant_id", "entity_id", "po_id"])
      .inTable("procurement.purchase_order")
      .onDelete("CASCADE");
    table.foreign(["tenant_id", "entity_id", "item_id"], "purchase_order_line_item_fk")
      .references(["tenant_id", "entity_id", "item_id"])
      .inTable("inventory.item");
  });

  await createTable(knex, "inventory", "warehouse", (table) => {
    table.uuid("warehouse_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "warehouse");
    table.uuid("site_id").nullable();
    table.string("code", 80).notNullable();
    table.string("name", 255).notNullable();
    table.string("status", 30).notNullable().defaultTo("ACTIVE");
    table.unique(["tenant_id", "warehouse_id"], "warehouse_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "warehouse_id"], "warehouse_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "code"], "warehouse_entity_code_unique");
    table.foreign(["tenant_id", "entity_id", "site_id"], "warehouse_site_fk")
      .references(["tenant_id", "entity_id", "site_id"])
      .inTable("org.site");
  });

  await createTable(knex, "inventory", "item_lot", (table) => {
    table.uuid("lot_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "item_lot");
    table.uuid("item_id").notNullable();
    table.string("lot_no", 100).notNullable();
    table.date("manufactured_at").nullable();
    table.date("expires_at").nullable();
    table.string("status", 30).notNullable().defaultTo("AVAILABLE");
    table.unique(["tenant_id", "lot_id"], "item_lot_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "lot_id"], "item_lot_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "item_id", "lot_no"], "item_lot_entity_item_no_unique");
    table.foreign(["tenant_id", "entity_id", "item_id"], "item_lot_item_fk")
      .references(["tenant_id", "entity_id", "item_id"])
      .inTable("inventory.item");
  });

  await createTable(knex, "inventory", "stock_movement", (table) => {
    table.uuid("movement_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "stock_movement");
    table.uuid("item_id").notNullable();
    table.uuid("site_id").nullable();
    table.uuid("warehouse_id").nullable();
    table.uuid("lot_id").nullable();
    table.string("movement_type", 40).notNullable();
    table.decimal("quantity", 18, 4).notNullable();
    table.decimal("unit_cost", 18, 6).nullable();
    table.timestamp("occurred_at", { useTz: true }).notNullable().defaultTo(table.client.raw("CURRENT_TIMESTAMP"));
    table.string("source_type", 60).nullable();
    table.uuid("source_id").nullable();
    table.check("quantity <> 0", [], "stock_movement_nonzero_quantity");
    table.foreign(["tenant_id", "entity_id", "item_id"], "stock_movement_item_fk")
      .references(["tenant_id", "entity_id", "item_id"])
      .inTable("inventory.item");
    table.foreign(["tenant_id", "entity_id", "site_id"], "stock_movement_site_fk")
      .references(["tenant_id", "entity_id", "site_id"])
      .inTable("org.site");
    table.foreign(["tenant_id", "entity_id", "warehouse_id"], "stock_movement_warehouse_fk")
      .references(["tenant_id", "entity_id", "warehouse_id"])
      .inTable("inventory.warehouse");
    table.foreign(["tenant_id", "entity_id", "lot_id"], "stock_movement_lot_fk")
      .references(["tenant_id", "entity_id", "lot_id"])
      .inTable("inventory.item_lot");
  });

  await createTable(knex, "inventory", "inventory_policy", (table) => {
    table.uuid("policy_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "inventory_policy");
    table.string("accounting_inventory_method", 20).notNullable();
    table.string("valuation_method", 20).notNullable();
    table.unique(["tenant_id", "entity_id"], "inventory_policy_entity_unique");
    table.check(
      "accounting_inventory_method IN ('PERMANENT', 'INTERMITTENT')",
      [],
      "inventory_policy_accounting_method_check"
    );
    table.check("valuation_method IN ('CUMP', 'FIFO', 'FEFO')", [], "inventory_policy_valuation_method_check");
  });

  await createTable(knex, "finance", "account", (table) => {
    table.uuid("account_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "account");
    table.string("account_code", 30).notNullable();
    table.string("account_name", 255).notNullable();
    table.string("account_class", 10).notNullable();
    table.uuid("parent_account_id").nullable();
    table.boolean("active").notNullable().defaultTo(true);
    table.unique(["tenant_id", "account_id"], "account_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "account_id"], "account_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "account_code"], "account_entity_code_unique");
    table.foreign(["tenant_id", "entity_id", "parent_account_id"], "account_parent_fk")
      .references(["tenant_id", "entity_id", "account_id"])
      .inTable("finance.account");
  });

  await createTable(knex, "finance", "journal", (table) => {
    table.uuid("journal_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "journal");
    table.string("code", 20).notNullable();
    table.string("name", 120).notNullable();
    table.unique(["tenant_id", "journal_id"], "journal_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "journal_id"], "journal_entity_id_unique");
    table.unique(["tenant_id", "entity_id", "code"], "journal_entity_code_unique");
  });

  await createTable(knex, "finance", "accounting_rule", (table) => {
    table.uuid("rule_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "accounting_rule");
    table.string("event_type", 80).notNullable();
    table.string("debit_account_code", 30).notNullable();
    table.string("credit_account_code", 30).notNullable();
    table.string("journal_code", 20).notNullable();
    table.boolean("active").notNullable().defaultTo(true);
    table.unique(["tenant_id", "entity_id", "event_type"], "accounting_rule_event_unique");
    table.foreign(["tenant_id", "entity_id", "debit_account_code"], "accounting_rule_debit_account_fk")
      .references(["tenant_id", "entity_id", "account_code"])
      .inTable("finance.account");
    table.foreign(["tenant_id", "entity_id", "credit_account_code"], "accounting_rule_credit_account_fk")
      .references(["tenant_id", "entity_id", "account_code"])
      .inTable("finance.account");
    table.foreign(["tenant_id", "entity_id", "journal_code"], "accounting_rule_journal_fk")
      .references(["tenant_id", "entity_id", "code"])
      .inTable("finance.journal");
  });

  await createTable(knex, "finance", "accounting_entry", (table) => {
    table.uuid("entry_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "accounting_entry");
    table.uuid("journal_id").notNullable();
    table.date("entry_date").notNullable();
    table.string("source_event_type", 80).notNullable();
    table.uuid("source_event_id").nullable();
    table.string("status", 20).notNullable().defaultTo("DRAFT");
    table.unique(["tenant_id", "entry_id"], "accounting_entry_tenant_id_unique");
    table.unique(["tenant_id", "entity_id", "entry_id"], "accounting_entry_entity_id_unique");
    table.foreign(["tenant_id", "entity_id", "journal_id"], "accounting_entry_journal_fk")
      .references(["tenant_id", "entity_id", "journal_id"])
      .inTable("finance.journal");
    table.index(["tenant_id", "source_event_type", "source_event_id"], "accounting_entry_source_idx");
  });

  await createTable(knex, "finance", "accounting_line", (table) => {
    table.uuid("line_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "accounting_line");
    table.uuid("entry_id").notNullable();
    table.uuid("account_id").notNullable();
    table.decimal("debit", 18, 2).notNullable().defaultTo(0);
    table.decimal("credit", 18, 2).notNullable().defaultTo(0);
    table.foreign(["tenant_id", "entity_id", "entry_id"], "accounting_line_entry_fk")
      .references(["tenant_id", "entity_id", "entry_id"])
      .inTable("finance.accounting_entry")
      .onDelete("CASCADE");
    table.foreign(["tenant_id", "entity_id", "account_id"], "accounting_line_account_fk")
      .references(["tenant_id", "entity_id", "account_id"])
      .inTable("finance.account");
    table.check("debit >= 0 AND credit >= 0", [], "accounting_line_nonnegative_check");
    table.check(
      "(debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0)",
      [],
      "accounting_line_one_sided_check"
    );
  });

  await createTable(knex, "finance", "analytic_axis", (table) => {
    table.uuid("axis_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    addEntityScope(table, "analytic_axis");
    table.string("code", 50).notNullable();
    table.string("name", 120).notNullable();
    table.unique(["tenant_id", "entity_id", "code"], "analytic_axis_entity_code_unique");
  });

  await createTable(knex, "audit", "event", (table) => {
    table.uuid("audit_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    table.uuid("org_entity_id").notNullable();
    table.uuid("entity_id").nullable();
    table.uuid("actor_id").nullable();
    table.string("entity_type", 80).notNullable();
    table.string("action", 40).notNullable();
    table.uuid("correlation_id").nullable();
    table.jsonb("before_data").nullable();
    table.jsonb("after_data").nullable();
    table.foreign(["tenant_id", "org_entity_id"], "audit_event_entity_scope_fk")
      .references(["tenant_id", "entity_id"])
      .inTable("org.entity");
    table.foreign(["tenant_id", "org_entity_id", "actor_id"], "audit_event_actor_fk")
      .references(["tenant_id", "entity_id", "user_id"])
      .inTable("sec.app_user");
    table.index(["tenant_id", "entity_type", "entity_id", "created_at"], "audit_event_entity_idx");
  });

  await createTable(knex, "migration", "cutover_status", (table) => {
    table.uuid("status_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    table.string("phase", 40).notNullable().defaultTo("PREPARE");
    table.string("source_schema", 63).notNullable().defaultTo("public");
    table.string("source_table", 63).notNullable();
    table.string("target_schema", 63).notNullable();
    table.string("target_table", 63).notNullable();
    table.string("status", 20).notNullable().defaultTo("PLANNED");
    table.text("notes").nullable();
    table.timestamp("last_run_at", { useTz: true }).nullable();
    table.unique([
      "tenant_id",
      "source_schema",
      "source_table",
      "target_schema",
      "target_table",
      "phase"
    ], "cutover_status_unique");
  });

  await createTable(knex, "migration", "legacy_entity_map", (table) => {
    table.uuid("map_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    addManagedColumns(table);
    table.string("source_schema", 63).notNullable().defaultTo("public");
    table.string("source_table", 63).notNullable();
    table.string("source_id", 255).notNullable();
    table.string("source_primary_key", 50).nullable();
    table.string("target_schema", 63).notNullable();
    table.string("target_table", 63).notNullable();
    table.uuid("target_id").notNullable();
    table.string("mapping_type", 30).notNullable().defaultTo("IDENTITY");
    table.string("match_confidence", 20).notNullable().defaultTo("PENDING");
    table.timestamp("verified_at", { useTz: true }).nullable();
    table.unique(["tenant_id", "source_schema", "source_table", "source_id"], "legacy_map_source_unique");
    table.unique(["tenant_id", "target_schema", "target_table", "target_id"], "legacy_map_target_unique");
  });
}

async function enforceAppendOnlyAudit(knex) {
  await knex.raw(`
    CREATE OR REPLACE FUNCTION audit.prevent_event_mutation()
    RETURNS trigger AS $$
    BEGIN
      RAISE EXCEPTION 'audit events are append-only';
    END;
    $$ LANGUAGE plpgsql
  `);
  await knex.raw('DROP TRIGGER IF EXISTS event_append_only_update ON "audit"."event"');
  await knex.raw('DROP TRIGGER IF EXISTS event_append_only_delete ON "audit"."event"');
  await knex.raw(`
    CREATE TRIGGER event_append_only_update
    BEFORE UPDATE ON "audit"."event"
    FOR EACH ROW EXECUTE FUNCTION audit.prevent_event_mutation()
  `);
  await knex.raw(`
    CREATE TRIGGER event_append_only_delete
    BEFORE DELETE ON "audit"."event"
    FOR EACH ROW EXECUTE FUNCTION audit.prevent_event_mutation()
  `);
}

exports.up = async function up(knex) {
  // SQLite test runs cover the legacy schema only, not this PostgreSQL DDL.
  if (!isPostgres(knex)) return;

  const appRole = await knex("pg_roles")
    .select("rolsuper", "rolbypassrls")
    .where({ rolname: "sigasp_app" })
    .first();
  if (!appRole) {
    throw new Error("Canonical schema preparation requires the restricted sigasp_app role.");
  }
  if (appRole.rolsuper || appRole.rolbypassrls) {
    throw new Error("Canonical schema preparation refuses a privileged or BYPASSRLS sigasp_app role.");
  }

  await knex.raw("CREATE EXTENSION IF NOT EXISTS pgcrypto");
  for (const schemaName of SCHEMAS) {
    await knex.raw("CREATE SCHEMA IF NOT EXISTS ??", [schemaName]);
  }

  await createCanonicalTables(knex);

  for (const [schemaName, tableName] of TABLES) {
    await enableTenantRls(knex, schemaName, tableName);
  }
  await enforceAppendOnlyAudit(knex);

  for (const schemaName of SCHEMAS.filter((name) => name !== "migration")) {
    await knex.raw("GRANT USAGE ON SCHEMA ?? TO sigasp_app", [schemaName]);
    await knex.raw(
      "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ?? TO sigasp_app",
      [schemaName]
    );
    await knex.raw(
      "ALTER DEFAULT PRIVILEGES IN SCHEMA ?? GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO sigasp_app",
      [schemaName]
    );
  }
};

exports.down = async function down() {
  throw new Error("Canonical cutover preparation is forward-only; do not drop schemas containing migrated data.");
};
