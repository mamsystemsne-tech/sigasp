exports.up = async function up(knex) {
  const isPostgres = ["pg", "postgresql"].includes(knex.client.config.client);
  // roles
  const hasRoles = await knex.schema.hasTable('roles');
  if (!hasRoles) {
    await knex.schema.createTable('roles', (table) => {
      table.increments('id').primary();
      table.string('name', 100).notNullable().unique();
      table.string('description', 1024).nullable();
      table.timestamps(true, true);
    });
  }

  // permissions
  const hasPermissions = await knex.schema.hasTable('permissions');
  if (!hasPermissions) {
    await knex.schema.createTable('permissions', (table) => {
      table.increments('id').primary();
      table.string('name', 150).notNullable().unique();
      table.string('description', 1024).nullable();
      table.timestamps(true, true);
    });
  }

  // role_permissions
  const hasRolePermissions = await knex.schema.hasTable('role_permissions');
  if (!hasRolePermissions) {
    await knex.schema.createTable('role_permissions', (table) => {
      table.increments('id').primary();
      table.integer('role_id').unsigned().notNullable();
      table.integer('permission_id').unsigned().notNullable();
      table.foreign('role_id').references('id').inTable('roles').onDelete('CASCADE');
      table.foreign('permission_id').references('id').inTable('permissions').onDelete('CASCADE');
      table.unique(['role_id','permission_id']);
    });
  }

  // user_roles
  const hasUserRoles = await knex.schema.hasTable('user_roles');
  if (!hasUserRoles) {
    await knex.schema.createTable('user_roles', (table) => {
      table.increments('id').primary();
      table.integer('user_id').unsigned().notNullable();
      table.integer('role_id').unsigned().notNullable();
      table.foreign('user_id').references('id').inTable('users').onDelete('CASCADE');
      table.foreign('role_id').references('id').inTable('roles').onDelete('CASCADE');
      table.unique(['user_id','role_id']);
    });
  }

  // seed default permissions
  const existing = await knex('permissions').select('name');
  const existingNames = existing.map((r) => r.name);
  const perms = [
    'purchase.create',
    'purchase.approve',
    'stock.create',
    'stock.transfer',
    'payment.create',
    'payment.approve'
  ];

  const toInsert = perms.filter((p) => !existingNames.includes(p)).map((p) => ({ name: p }));
  if (toInsert.length) {
    await knex('permissions').insert(toInsert);
  }
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('user_roles');
  await knex.schema.dropTableIfExists('role_permissions');
  await knex.schema.dropTableIfExists('permissions');
  await knex.schema.dropTableIfExists('roles');
};
