/**
 * Routes module for procurement.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildEnterpriseModuleRoutes = require('../enterpriseModuleRoutes');

module.exports = buildEnterpriseModuleRoutes({
  moduleName: 'Procurement',
  permission: 'procurement:read',
  workflows: ['Plan', 'Tender', 'Evaluate', 'Award', 'Contract', 'Monitor'],
  resources: [
    { name: 'framework_contracts', table: 'framework_contracts', description: 'Contrats cadres' },
    { name: 'vendor_evaluation', table: 'vendor_evaluations', description: 'Évaluation fournisseur' },
    { name: 'supplier_scorecards', table: 'supplier_scorecards', description: 'Scorecards fournisseurs' },
    { name: 'purchase_plan', table: 'purchase_plans', description: 'Plan d’achat' },
    { name: 'forecast', table: 'forecasts', description: 'Prévisions' },
    { name: 'tender_management', table: 'tenders', description: 'Appels d’offres' }
  ]
});
