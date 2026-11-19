/**
 * Routes module for inventory.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildEnterpriseModuleRoutes = require('../enterpriseModuleRoutes');

module.exports = buildEnterpriseModuleRoutes({
  moduleName: 'Inventory',
  permission: 'inventory:read',
  workflows: ['Count', 'Reserve', 'Inspect', 'Quarantine', 'Release', 'Adjust'],
  resources: [
    { name: 'cycle_count', table: 'cycle_counts', description: 'Inventaires tournants' },
    { name: 'stock_reservation', table: 'stock_reservations', description: 'Réservations de stock' },
    { name: 'quality_control', table: 'quality_controls', description: 'Contrôles qualité' },
    { name: 'quarantine_stock', table: 'quarantine_stocks', description: 'Stocks en quarantaine' },
    { name: 'serialized_items', table: 'serialized_items', description: 'Articles sérialisés' },
    { name: 'asset_tracking', table: 'asset_tracking', description: 'Suivi des actifs' }
  ]
});
