/**
 * Module backend : modules/security/schemas.js.
 *
 * Ce fichier fait partie du domaine métier ou de l'API backend et doit être
 * documenté par un commentaire d'en-tête décrivant sa responsabilité.
 */

const roleSchema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string' },
    description: { type: 'string' }
  }
};

const permissionSchema = {
  type: 'object',
  required: ['name'],
  properties: {
    name: { type: 'string' },
    description: { type: 'string' }
  }
};

module.exports = { roleSchema, permissionSchema };
