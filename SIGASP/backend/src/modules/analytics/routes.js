/**
 * Routes module for analytics.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildEnterpriseModuleRoutes = require('../enterpriseModuleRoutes');

module.exports = buildEnterpriseModuleRoutes({
  moduleName: 'Analytics',
  permission: 'analytics:read',
  workflows: ['Collect', 'Aggregate', 'Publish', 'Review'],
  resources: [
    { name: 'dashboards', table: 'analytics_dashboards', description: 'Tableaux de bord par audience' },
    { name: 'widgets', table: 'analytics_widgets', description: 'Widgets KPI et visualisations' }
  ]
});
