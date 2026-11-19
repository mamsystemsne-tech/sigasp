exports.up = async function(knex) {
  await knex.schema.createTable("users", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("username").notNullable().unique();
    table.string("password_hash").notNullable();
    table.boolean("active").notNullable().defaultTo(true);
    table.timestamps(true, true);
  });

  await knex.schema.createTable("purchase_requests", table => {
    table.uuid("id").primary().defaultTo(knex.raw("gen_random_uuid()"));
    table.string("status").notNullable().defaultTo("DRAFT");
    table.string("reference").notNullable().unique();
    table.timestamps(true, true);
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists("purchase_requests");
  await knex.schema.dropTableIfExists("users");
};
