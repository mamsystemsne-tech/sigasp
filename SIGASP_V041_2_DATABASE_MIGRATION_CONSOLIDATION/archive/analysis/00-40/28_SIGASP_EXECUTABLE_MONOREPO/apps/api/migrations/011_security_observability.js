exports.up=async function(knex){
 await knex.schema.withSchema("sec").createTable("refresh_token",t=>{
  t.uuid("token_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.uuid("user_id").notNullable().references("user_id").inTable("sec.app_user").onDelete("CASCADE");
  t.string("token_hash",128).notNullable().unique();
  t.timestamp("expires_at",{useTz:true}).notNullable();
  t.boolean("revoked").notNullable().defaultTo(false);
  t.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
 await knex.schema.withSchema("audit").createTable("operational_event",t=>{
  t.uuid("operational_event_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("level",20).notNullable();
  t.string("event",100).notNullable();
  t.jsonb("payload").notNullable().defaultTo("{}");
  t.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
};
exports.down=async function(knex){
 await knex.schema.withSchema("audit").dropTableIfExists("operational_event");
 await knex.schema.withSchema("sec").dropTableIfExists("refresh_token");
};
