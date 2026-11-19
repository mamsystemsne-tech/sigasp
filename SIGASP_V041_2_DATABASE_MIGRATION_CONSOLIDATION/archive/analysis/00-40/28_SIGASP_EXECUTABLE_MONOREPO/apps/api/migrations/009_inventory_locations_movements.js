exports.up=async function(knex){
 await knex.schema.withSchema("inventory").createTable("location",t=>{
  t.uuid("location_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("code",50).notNullable().unique();
  t.string("name",150).notNullable();
  t.boolean("active").notNullable().defaultTo(true);
 });
 await knex.schema.withSchema("inventory").createTable("stock_reservation",t=>{
  t.uuid("reservation_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.uuid("item_id").notNullable().references("item_id").inTable("ref.item");
  t.uuid("location_id").nullable().references("location_id").inTable("inventory.location");
  t.decimal("quantity",18,4).notNullable();
  t.string("reference_type",50).nullable();
  t.uuid("reference_id").nullable();
  t.string("status",30).notNullable().defaultTo("ACTIVE");
  t.check("quantity > 0");
  t.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
 await knex.schema.withSchema("inventory").createTable("movement",t=>{
  t.uuid("movement_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("movement_no",50).notNullable().unique();
  t.string("movement_type",30).notNullable();
  t.uuid("item_id").notNullable().references("item_id").inTable("ref.item");
  t.uuid("from_location_id").nullable().references("location_id").inTable("inventory.location");
  t.uuid("to_location_id").nullable().references("location_id").inTable("inventory.location");
  t.decimal("quantity",18,4).notNullable();
  t.decimal("unit_cost",18,4).nullable();
  t.string("valuation_method",10).nullable();
  t.uuid("source_id").nullable();
  t.check("quantity > 0");
  t.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
};
exports.down=async function(knex){
 await knex.schema.withSchema("inventory").dropTableIfExists("movement");
 await knex.schema.withSchema("inventory").dropTableIfExists("stock_reservation");
 await knex.schema.withSchema("inventory").dropTableIfExists("location");
};
