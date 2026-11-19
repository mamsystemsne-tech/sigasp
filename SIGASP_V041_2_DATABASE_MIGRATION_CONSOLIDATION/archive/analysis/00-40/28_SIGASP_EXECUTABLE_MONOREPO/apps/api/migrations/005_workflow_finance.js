exports.up=async function(knex){
 await knex.schema.withSchema("workflow").createTable("task",table=>{
  table.uuid("task_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  table.string("entity_type",100).notNullable();
  table.uuid("entity_id").notNullable();
  table.string("status",30).notNullable().defaultTo("OPEN");
  table.uuid("assigned_to").nullable().references("user_id").inTable("sec.app_user");
  table.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
 await knex.schema.withSchema("finance").createTable("accounting_event",table=>{
  table.uuid("event_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  table.string("event_type",100).notNullable();
  table.string("source_type",100).notNullable();
  table.uuid("source_id").notNullable();
  table.string("status",30).notNullable().defaultTo("PENDING");
  table.jsonb("payload");
  table.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
};
exports.down=async function(knex){
 await knex.schema.withSchema("finance").dropTableIfExists("accounting_event");
 await knex.schema.withSchema("workflow").dropTableIfExists("task");
};
