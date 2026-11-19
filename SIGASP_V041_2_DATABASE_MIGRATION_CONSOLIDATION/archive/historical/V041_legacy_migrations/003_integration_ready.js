exports.up=async k=>{
await k.schema.createTable("purchase_orders",t=>{t.increments("id");t.string("reference").unique().notNullable();t.string("supplier_code").notNullable();t.string("status").notNullable();t.timestamps(true,true)});
await k.schema.createTable("purchase_order_lines",t=>{t.increments("id");t.integer("purchase_order_id").references("id").inTable("purchase_orders").onDelete("CASCADE");t.string("sku").notNullable();t.decimal("quantity_ordered",14,3).notNullable();t.decimal("quantity_received",14,3).notNullable().defaultTo(0);t.decimal("unit_price",18,4).notNullable()});
await k.schema.createTable("goods_receipts",t=>{t.increments("id");t.string("reference").unique().notNullable();t.integer("purchase_order_id").references("id").inTable("purchase_orders");t.string("status").notNullable();t.timestamps(true,true)});
await k.schema.createTable("goods_receipt_lines",t=>{t.increments("id");t.integer("goods_receipt_id").references("id").inTable("goods_receipts").onDelete("CASCADE");t.string("sku");t.decimal("quantity_received",14,3);t.decimal("unit_cost",18,4)});
await k.schema.createTable("audit_events",t=>{t.increments("id");t.string("actor_id");t.string("action").notNullable();t.string("entity_type").notNullable();t.string("entity_id");t.text("before_state");t.text("after_state");t.timestamps(true,true)});
};
exports.down=async k=>{for(const x of ["audit_events","goods_receipt_lines","goods_receipts","purchase_order_lines","purchase_orders"])await k.schema.dropTableIfExists(x)};
