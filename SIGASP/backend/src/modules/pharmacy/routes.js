/**
 * Routes module for pharmacy.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildEnterpriseModuleRoutes = require('../enterpriseModuleRoutes');

module.exports = buildEnterpriseModuleRoutes({
  moduleName: 'Pharmacy',
  permission: 'pharmacy:read',
  workflows: ['Prescription', 'Validation', 'Dispensing', 'Cold Chain Check', 'Controlled Release'],
  resources: [
    { name: 'patients', table: 'patients', description: 'Patients' },
    { name: 'prescriptions', table: 'prescriptions', description: 'Prescriptions' },
    { name: 'dispensing', table: 'dispensing', description: 'Dispensation' },
    { name: 'vaccines', table: 'vaccines', description: 'Vaccins' },
    { name: 'cold_chain_monitoring', table: 'cold_chain_monitoring', description: 'Suivi chaîne du froid' },
    { name: 'controlled_substances', table: 'controlled_substances', description: 'Substances contrôlées' }
  ]
});
