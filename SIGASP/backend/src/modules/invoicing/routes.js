/**
 * Routes module for invoicing.
 *
 * Expose les endpoints REST et applique l'authentification, la validation
 * et les permissions. Ce fichier doit rester léger : il délègue la logique
 * métier au service et la persistence au repository.
 */

const buildEnterpriseModuleRoutes = require('../enterpriseModuleRoutes');

module.exports = buildEnterpriseModuleRoutes({
  moduleName: 'Invoicing',
  permission: 'invoicing:read',
  workflows: ['Draft', 'Submitted', 'Approved', 'Posted', 'Paid', 'Closed'],
  resources: [
    { name: 'sales_invoices', table: 'sales_invoices', description: 'Factures client' },
    { name: 'purchase_invoices', table: 'purchase_invoices', description: 'Factures fournisseur' },
    { name: 'invoice_lines', table: 'invoice_lines', description: 'Lignes de facture' },
    { name: 'invoice_taxes', table: 'invoice_taxes', description: 'Taxes et TVA' },
    { name: 'payment_terms', table: 'payment_terms', description: 'Conditions de paiement' },
    { name: 'payment_schedule', table: 'payment_schedules', description: 'Échéanciers' },
    { name: 'credit_notes', table: 'sales_credit_notes', description: 'Avoirs' }
  ]
});
