exports.up=async function(knex){
 await knex.schema.withSchema("finance").createTable("journal",t=>{
  t.uuid("journal_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("code",20).notNullable().unique();
  t.string("name",100).notNullable();
  t.boolean("active").notNullable().defaultTo(true);
 });
 await knex.schema.withSchema("finance").createTable("journal_entry",t=>{
  t.uuid("journal_entry_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.uuid("journal_id").notNullable().references("journal_id").inTable("finance.journal");
  t.string("entry_no",50).notNullable().unique();
  t.date("entry_date").notNullable();
  t.string("status",30).notNullable().defaultTo("DRAFT");
  t.uuid("source_event_id").nullable().references("event_id").inTable("finance.accounting_event");
  t.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
 await knex.schema.withSchema("finance").createTable("journal_line",t=>{
  t.uuid("journal_line_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.uuid("journal_entry_id").notNullable().references("journal_entry_id").inTable("finance.journal_entry").onDelete("CASCADE");
  t.string("account_code",30).notNullable();
  t.decimal("debit",18,4).notNullable().defaultTo(0);
  t.decimal("credit",18,4).notNullable().defaultTo(0);
  t.string("label",255).nullable();
  t.check("debit >= 0");t.check("credit >= 0");
  t.check("NOT (debit > 0 AND credit > 0)");
 });
};
exports.down=async function(knex){
 await knex.schema.withSchema("finance").dropTableIfExists("journal_line");
 await knex.schema.withSchema("finance").dropTableIfExists("journal_entry");
 await knex.schema.withSchema("finance").dropTableIfExists("journal");
};
