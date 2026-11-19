/**
 * Repository layer for audit.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildAuditRepository(db) {
  return {
/**
 * Crée un nouvel enregistrement dans le module Audit.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Audit.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createEvent(event) {
      const [created] = await db('audit_events').insert(event).returning('*');
      return created;
    },

/**
 * Crée un nouvel enregistrement dans le module Audit.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Audit.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createLog(log) {
      const [created] = await db('audit_logs').insert(log).returning('*');
      return created;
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
      const query = db('audit_logs');

      if (filters.user) query.where('user', filters.user);
      if (filters.tenant) query.where('tenant', filters.tenant);
      if (filters.module) query.where('module', filters.module);
      if (filters.action) query.where('action', filters.action);
      if (filters.startDate) query.where('timestamp', '>=', filters.startDate);
      if (filters.endDate) query.where('timestamp', '<=', filters.endDate);

      return query.orderBy('timestamp', 'desc').limit(filters.limit || 100);
    },
  };
}

module.exports = buildAuditRepository;
