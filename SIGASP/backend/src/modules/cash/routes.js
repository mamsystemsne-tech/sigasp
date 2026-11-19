/**
 * Routes module for cash.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildEnterpriseModuleRoutes = require('../enterpriseModuleRoutes');

module.exports = buildEnterpriseModuleRoutes({
  moduleName: 'Cash',
  permission: 'cash:read',
  workflows: ['Ouverture', 'Encaissements', 'Décaissements', 'Contrôle', 'Clôture', 'Validation', 'Journal Comptable'],
  resources: [
    { name: 'cash_registers', table: 'cash_registers', description: 'Caisses' },
    { name: 'cash_sessions', table: 'cash_sessions', description: 'Sessions de caisse' },
    { name: 'cash_movements', table: 'cash_movements', description: 'Encaissements et décaissements' },
    { name: 'cash_counts', table: 'cash_counts', description: 'Comptages physiques' },
    { name: 'cash_closings', table: 'cash_closings', description: 'Clôtures de caisse' },
    { name: 'cash_reconciliation', table: 'cash_reconciliations', description: 'Rapprochement caisse' }
  ]
});
