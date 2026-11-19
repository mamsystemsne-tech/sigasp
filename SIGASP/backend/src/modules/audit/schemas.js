/**
 * Module backend : modules/audit/schemas.js.
 *
 * Ce fichier fait partie du domaine métier ou de l'API backend et doit être
 * documenté par un commentaire d'en-tête décrivant sa responsabilité.
 */

const auditActionSchema = {
  type: 'object',
  required: ['user', 'tenant', 'module', 'action'],
  properties: {
    user: { type: 'string' },
    tenant: { type: 'string' },
    module: { type: 'string' },
    action: { type: 'string' },
    before: { type: 'object' },
    after: { type: 'object' },
    timestamp: { type: 'string', format: 'date-time' },
  },
};

module.exports = { auditActionSchema };
