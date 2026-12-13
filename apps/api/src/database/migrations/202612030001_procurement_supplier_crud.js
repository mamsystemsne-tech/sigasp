const PERMISSIONS = [
  ['procurement:suppliers:update', 'Modifier les informations des fournisseurs'],
  ['procurement:suppliers:delete', 'Désactiver un fournisseur sans supprimer son historique'],
];

exports.up = async function up(knex) {
  await knex.schema.alterTable('procurement_suppliers', (table) => {
    table.integer('version').notNullable().defaultTo(1);
    table.timestamp('updated_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  await knex('permissions').insert(PERMISSIONS.map(([code, description]) => ({
    code,
    description,
  })));
  await knex('role_permissions').insert(
    ['ORG_ADMIN', 'PROCUREMENT_MANAGER'].flatMap((roleCode) => (
      PERMISSIONS.map(([permission]) => ({
        role_code: roleCode,
        permission_code: permission,
      }))
    )),
  );
};

exports.down = async function down(knex) {
  await knex('role_permissions')
    .whereIn('permission_code', PERMISSIONS.map(([code]) => code))
    .del();
  await knex('permissions')
    .whereIn('code', PERMISSIONS.map(([code]) => code))
    .del();
  await knex.schema.alterTable('procurement_suppliers', (table) => {
    table.dropColumn('updated_at');
    table.dropColumn('version');
  });
};
