/**
 * Service layer for audit.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

function buildAuditService({ auditRepository, eventBus }) {
  return {
    async recordAction({ user, tenant, module, action, before, after, timestamp }) {
      const payload = {
        user,
        tenant,
        module,
        action,
        before: before || {},
        after: after || {},
        timestamp: timestamp || new Date().toISOString(),
      };

      const auditEvent = await auditRepository.createEvent(payload);
      const auditLog = await auditRepository.createLog({
        ...payload,
        event_id: auditEvent.id,
      });

      eventBus.emit('audit.recorded', { auditEvent, auditLog });
      return { auditEvent, auditLog };
    },

/**
 * Liste les enregistrements du module Audit.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Audit.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listLogs(filters = {}) {
      return auditRepository.listLogs(filters);
    },
  };
}

module.exports = buildAuditService;
