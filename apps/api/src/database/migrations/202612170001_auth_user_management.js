'use strict';

const PERMISSION = ['users:update', 'Modifier ou désactiver les comptes utilisateurs'];

exports.up = async function up(knex) {
  await knex.schema.alterTable('users', (table) => {
    table.integer('version').notNullable().defaultTo(1);
  });
  await knex('permissions').insert({ code: PERMISSION[0], description: PERMISSION[1] });
  await knex('role_permissions').insert({ role_code: 'ORG_ADMIN', permission_code: PERMISSION[0] });
};

exports.down = async function down(knex) {
  await knex('role_permissions').where({ permission_code: PERMISSION[0] }).del();
  await knex('permissions').where({ code: PERMISSION[0] }).del();
  await knex.schema.alterTable('users', (table) => table.dropColumn('version'));
};
