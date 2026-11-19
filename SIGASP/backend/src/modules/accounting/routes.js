/**
 * Routes module for accounting.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildEnterpriseModuleRoutes = require('../enterpriseModuleRoutes');

module.exports = buildEnterpriseModuleRoutes({
  moduleName: 'Accounting',
  permission: 'accounting:read',
  workflows: ['Draft', 'Posted', 'Reconciled', 'Closed'],
  resources: [
    { name: 'chart_of_accounts', table: 'accounting_accounts', description: 'Plan comptable' },
    { name: 'journals', table: 'accounting_journals', description: 'Journaux' },
    { name: 'journal_entries', table: 'accounting_entries', description: 'Écritures' },
    { name: 'ledger', table: 'ledger_entries', description: 'Grand livre' },
    { name: 'fiscal_years', table: 'fiscal_years', description: 'Exercices fiscaux' },
    { name: 'currencies', table: 'currencies', description: 'Devises' }
  ]
});
