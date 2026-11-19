'use strict';

exports.up = async function up(knex) {
  await knex('permissions')
    .insert({
      code: 'users:mfa:recover',
      description: 'Réinitialiser le facteur MFA d’un utilisateur après vérification opérateur',
    })
    .onConflict('code')
    .ignore();
  await knex('role_permissions')
    .insert({ role_code: 'ORG_ADMIN', permission_code: 'users:mfa:recover' })
    .onConflict(['role_code', 'permission_code'])
    .ignore();
};

exports.down = async function down(knex) {
  await knex('role_permissions')
    .where({ permission_code: 'users:mfa:recover' })
    .del();
  await knex('permissions')
    .where({ code: 'users:mfa:recover' })
    .del();
};
