exports.up=async function(knex){
 await knex.schema.withSchema("audit").createTable("event",table=>{
  table.uuid("event_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  table.uuid("actor_id").nullable();
  table.string("action",100).notNullable();
  table.string("entity_type",100).notNullable();
  table.uuid("entity_id").nullable();
  table.jsonb("payload");
  table.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
};
exports.down=async knex=>knex.schema.withSchema("audit").dropTableIfExists("event");
