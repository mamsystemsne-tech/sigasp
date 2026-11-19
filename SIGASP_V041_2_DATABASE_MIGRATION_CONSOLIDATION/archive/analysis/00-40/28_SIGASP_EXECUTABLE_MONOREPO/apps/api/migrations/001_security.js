exports.up=async function(knex){
 await knex.schema.withSchema("sec").createTable("app_user",table=>{
   table.uuid("user_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
   table.string("username",100).notNullable().unique();
   table.string("password_hash",255).notNullable();
   table.boolean("active").notNullable().defaultTo(true);
   table.timestamp("created_at",{useTz:true}).notNullable().defaultTo(knex.fn.now());
 });
 await knex.schema.withSchema("sec").createTable("role",table=>{
   table.uuid("role_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
   table.string("code",100).notNullable().unique();
 });
 await knex.schema.withSchema("sec").createTable("permission",table=>{
   table.uuid("permission_id").primary().defaultTo(knex.raw("gen_random_uuid()"));
   table.string("code",150).notNullable().unique();
 });
 await knex.schema.withSchema("sec").createTable("user_role",table=>{
   table.uuid("user_id").references("user_id").inTable("sec.app_user").onDelete("CASCADE");
   table.uuid("role_id").references("role_id").inTable("sec.role").onDelete("CASCADE");
   table.primary(["user_id","role_id"]);
 });
 await knex.schema.withSchema("sec").createTable("role_permission",table=>{
   table.uuid("role_id").references("role_id").inTable("sec.role").onDelete("CASCADE");
   table.uuid("permission_id").references("permission_id").inTable("sec.permission").onDelete("CASCADE");
   table.primary(["role_id","permission_id"]);
 });
};
exports.down=async function(knex){
 await knex.schema.withSchema("sec").dropTableIfExists("role_permission");
 await knex.schema.withSchema("sec").dropTableIfExists("user_role");
 await knex.schema.withSchema("sec").dropTableIfExists("permission");
 await knex.schema.withSchema("sec").dropTableIfExists("role");
 await knex.schema.withSchema("sec").dropTableIfExists("app_user");
};
