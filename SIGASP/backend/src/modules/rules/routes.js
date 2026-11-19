/**
 * Routes module for rules.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildEnterpriseModuleRoutes = require('../enterpriseModuleRoutes');

module.exports = buildEnterpriseModuleRoutes({
  moduleName: 'Rules',
  permission: 'rules:read',
  workflows: ['Draft', 'Active', 'Suspended', 'Retired'],
  resources: [
    { name: 'business_rules', table: 'business_rules', description: 'Règles métier configurables' },
    { name: 'rule_evaluations', table: 'rule_evaluations', description: 'Historique d’évaluation' }
  ]
});
