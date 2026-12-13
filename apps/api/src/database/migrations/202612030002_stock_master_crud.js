'use strict';

const PERMISSIONS = [
  ['stock:products:update', 'Modifier et désactiver les fiches produit Stock'],
  ['stock:warehouses:update', 'Modifier et désactiver les entrepôts Stock'],
  ['stock:locations:update', 'Modifier et désactiver les emplacements Stock'],
];

exports.up = async function up(knex) {
  await knex.schema.alterTable('warehouses', (table) => {
    table.integer('version').notNullable().defaultTo(1);
  });
  await knex.schema.alterTable('warehouse_locations', (table) => {
    table.integer('version').notNullable().defaultTo(1);
  });

  await knex('permissions').insert(PERMISSIONS.map(([code, description]) => ({ code, description })));
  await knex('role_permissions').insert(
    ['ORG_ADMIN', 'STOCK_MANAGER'].flatMap((roleCode) => (
      PERMISSIONS.map(([permission]) => ({ role_code: roleCode, permission_code: permission }))
    )),
  );
};

exports.down = async function down(knex) {
  await knex('role_permissions').whereIn('permission_code', PERMISSIONS.map(([code]) => code)).del();
  await knex('permissions').whereIn('code', PERMISSIONS.map(([code]) => code)).del();
  await knex.schema.alterTable('warehouse_locations', (table) => table.dropColumn('version'));
  await knex.schema.alterTable('warehouses', (table) => table.dropColumn('version'));
};
