exports.up=async function(knex){
 await knex.schema.withSchema("ref").createTable("item",t=>{
  t.uuid("item_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("code",100).notNullable().unique();
  t.string("name",255).notNullable();
  t.string("unit",30).notNullable();
  t.boolean("active").notNullable().defaultTo(true);
  t.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
 await knex.schema.withSchema("ref").createTable("supplier",t=>{
  t.uuid("supplier_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("code",100).notNullable().unique();
  t.string("name",255).notNullable();
  t.boolean("active").notNullable().defaultTo(true);
 });
 await knex.schema.withSchema("procurement").createTable("purchase_request_line",t=>{
  t.uuid("line_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.uuid("purchase_request_id").notNullable().references("purchase_request_id").inTable("procurement.purchase_request").onDelete("CASCADE");
  t.uuid("item_id").notNullable().references("item_id").inTable("ref.item");
  t.decimal("quantity",18,4).notNullable();
  t.decimal("estimated_unit_price",18,4).nullable();
  t.check("quantity > 0");
 });
 await knex.schema.withSchema("procurement").alterTable("purchase_request",t=>{
  t.string("currency",3).notNullable().defaultTo("XOF");
  t.string("workflow_status",30).notNullable().defaultTo("DRAFT");
 });
};
exports.down=async function(knex){
 await knex.schema.withSchema("procurement").alterTable("purchase_request",t=>{
  t.dropColumn("workflow_status");t.dropColumn("currency");
 });
 await knex.schema.withSchema("procurement").dropTableIfExists("purchase_request_line");
 await knex.schema.withSchema("ref").dropTableIfExists("supplier");
 await knex.schema.withSchema("ref").dropTableIfExists("item");
};
