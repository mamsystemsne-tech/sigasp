exports.up=async function(knex){
 await knex.schema.withSchema("inventory").createTable("stock_movement",table=>{
  table.uuid("movement_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  table.uuid("item_id").notNullable();
  table.string("movement_type",30).notNullable();
  table.decimal("quantity",18,4).notNullable();
  table.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
};
exports.down=async knex=>knex.schema.withSchema("inventory").dropTableIfExists("stock_movement");
