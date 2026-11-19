exports.up = async function up(knex) {
  await knex.schema.createTable("products", table => {
    table.uuid("id").primary();
    table.uuid("owner_id").notNullable().references("id").inTable("users").onDelete("CASCADE");
    table.string("name", 255).notNullable();
    table.string("category", 120).notNullable();
    table.text("description").notNullable();
    table.string("photo_path", 500);
    table.string("stock_status", 32).notNullable().defaultTo("in_stock");
    table.timestamps(true, true);
    table.index(["owner_id", "created_at"]);
  });
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists("products");
};
