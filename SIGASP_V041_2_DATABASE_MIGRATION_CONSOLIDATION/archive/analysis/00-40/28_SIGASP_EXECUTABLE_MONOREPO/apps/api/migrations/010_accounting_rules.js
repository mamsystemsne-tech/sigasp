exports.up=async function(knex){
 await knex.schema.withSchema("finance").createTable("accounting_rule",t=>{
  t.uuid("rule_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("event_type",100).notNullable().unique();
  t.string("journal_code",20).notNullable();
  t.string("debit_account",30).notNullable();
  t.string("credit_account",30).notNullable();
  t.string("label_template",255).nullable();
  t.boolean("active").notNullable().defaultTo(true);
 });
 await knex.schema.withSchema("finance").createTable("accounting_period",t=>{
  t.uuid("period_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
  t.string("code",20).notNullable().unique();
  t.date("start_date").notNullable();
  t.date("end_date").notNullable();
  t.string("status",20).notNullable().defaultTo("OPEN");
 });
};
exports.down=async function(knex){
 await knex.schema.withSchema("finance").dropTableIfExists("accounting_period");
 await knex.schema.withSchema("finance").dropTableIfExists("accounting_rule");
};
