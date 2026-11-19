/**
 * Routes module for compliance.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildEnterpriseModuleRoutes = require('../enterpriseModuleRoutes');

module.exports = buildEnterpriseModuleRoutes({
  moduleName: 'Compliance',
  permission: 'compliance:read',
  workflows: ['Control', 'Finding', 'Recommendation', 'Evidence', 'Closure'],
  resources: [
    { name: 'policies', table: 'compliance_policies', description: 'Politiques' },
    { name: 'controls', table: 'compliance_controls', description: 'Contrôles' },
    { name: 'findings', table: 'compliance_findings', description: 'Constats' },
    { name: 'recommendations', table: 'compliance_recommendations', description: 'Recommandations' },
    { name: 'evidence', table: 'compliance_evidence', description: 'Éléments probants' },
    { name: 'risk_register', table: 'risk_register', description: 'Registre des risques' }
  ]
});
