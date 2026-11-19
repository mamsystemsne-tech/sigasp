exports.up=async function(knex){
 await knex.schema.withSchema("procurement").createTable("purchase_request",table=>{
  table.uuid("purchase_request_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  table.string("request_no",50).notNullable().unique();
  table.uuid("created_by").notNullable().references("user_id").inTable("sec.app_user");
  table.string("status",30).notNullable().defaultTo("DRAFT");
  table.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
};
exports.down=async knex=>knex.schema.withSchema("procurement").dropTableIfExists("purchase_request");
