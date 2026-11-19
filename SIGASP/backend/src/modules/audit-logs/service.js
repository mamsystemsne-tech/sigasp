/**
 * Service layer for audit-logs.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

function buildAuditLogsService({ auditLogsRepository }) {
  return {
/**
 * Liste les enregistrements du module Audit Logs.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Audit Logs.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async list(organizationId, filters = {}) {
      return auditLogsRepository.listByOrganization(organizationId, filters);
    }
  };
}

module.exports = buildAuditLogsService;
