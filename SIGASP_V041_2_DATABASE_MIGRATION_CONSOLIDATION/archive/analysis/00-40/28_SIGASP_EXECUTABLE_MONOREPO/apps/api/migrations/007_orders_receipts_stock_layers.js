exports.up=async function(knex){
 await knex.schema.withSchema("procurement").createTable("purchase_order",t=>{
  t.uuid("purchase_order_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("order_no",50).notNullable().unique();
  t.uuid("supplier_id").notNullable().references("supplier_id").inTable("ref.supplier");
  t.uuid("source_request_id").nullable().references("purchase_request_id").inTable("procurement.purchase_request");
  t.string("status",30).notNullable().defaultTo("DRAFT");
  t.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
 await knex.schema.withSchema("procurement").createTable("purchase_order_line",t=>{
  t.uuid("order_line_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.uuid("purchase_order_id").notNullable().references("purchase_order_id").inTable("procurement.purchase_order").onDelete("CASCADE");
  t.uuid("item_id").notNullable().references("item_id").inTable("ref.item");
  t.decimal("quantity",18,4).notNullable();
  t.decimal("unit_price",18,4).notNullable();
  t.check("quantity > 0");t.check("unit_price >= 0");
 });
 await knex.schema.withSchema("procurement").createTable("goods_receipt",t=>{
  t.uuid("receipt_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("receipt_no",50).notNullable().unique();
  t.uuid("purchase_order_id").nullable().references("purchase_order_id").inTable("procurement.purchase_order");
  t.string("status",30).notNullable().defaultTo("DRAFT");
  t.timestamp("received_at",{useTz:true}).nullable();
  t.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
 await knex.schema.withSchema("procurement").createTable("goods_receipt_line",t=>{
  t.uuid("receipt_line_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.uuid("receipt_id").notNullable().references("receipt_id").inTable("procurement.goods_receipt").onDelete("CASCADE");
  t.uuid("item_id").notNullable().references("item_id").inTable("ref.item");
  t.decimal("quantity",18,4).notNullable();
  t.decimal("unit_cost",18,4).notNullable();
  t.check("quantity > 0");t.check("unit_cost >= 0");
 });
 await knex.schema.withSchema("inventory").createTable("stock_layer",t=>{
  t.uuid("layer_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.uuid("item_id").notNullable().references("item_id").inTable("ref.item");
  t.uuid("receipt_line_id").nullable().references("receipt_line_id").inTable("procurement.goods_receipt_line");
  t.decimal("initial_quantity",18,4).notNullable();
  t.decimal("remaining_quantity",18,4).notNullable();
  t.decimal("unit_cost",18,4).notNullable();
  t.date("expiry_date").nullable();
  t.timestamp("received_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
  t.check("initial_quantity >= 0");t.check("remaining_quantity >= 0");
 });
};
exports.down=async function(knex){
 await knex.schema.withSchema("inventory").dropTableIfExists("stock_layer");
 await knex.schema.withSchema("procurement").dropTableIfExists("goods_receipt_line");
 await knex.schema.withSchema("procurement").dropTableIfExists("goods_receipt");
 await knex.schema.withSchema("procurement").dropTableIfExists("purchase_order_line");
 await knex.schema.withSchema("procurement").dropTableIfExists("purchase_order");
};
