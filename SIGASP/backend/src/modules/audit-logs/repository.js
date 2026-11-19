/**
 * Repository layer for audit-logs.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildAuditLogsRepository(db) {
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
    async listByOrganization(organizationId, filters = {}) {
      const query = db('audit_logs').where('organization_id', organizationId);

      if (filters.user_id !== undefined && filters.user_id !== null) {
        query.where('user_id', filters.user_id);
      }

      if (filters.action) {
        query.where('action', filters.action);
      }

      if (filters.entity_type) {
        query.where('entity_type', filters.entity_type);
      }

      if (filters.entity_id !== undefined && filters.entity_id !== null) {
        query.where('entity_id', filters.entity_id);
      }

      if (filters.startDate) {
        query.where('timestamp', '>=', filters.startDate);
      }

      if (filters.endDate) {
        query.where('timestamp', '<=', filters.endDate);
      }

      const page = Number(filters.page || 1);
      const limit = Number(filters.limit || 20);
      const offset = (page - 1) * limit;

      const countQuery = db('audit_logs').where('organization_id', organizationId);
      if (filters.user_id !== undefined && filters.user_id !== null) {
        countQuery.where('user_id', filters.user_id);
      }
      if (filters.action) {
        countQuery.where('action', filters.action);
      }
      if (filters.entity_type) {
        countQuery.where('entity_type', filters.entity_type);
      }
      if (filters.entity_id !== undefined && filters.entity_id !== null) {
        countQuery.where('entity_id', filters.entity_id);
      }
      if (filters.startDate) {
        countQuery.where('timestamp', '>=', filters.startDate);
      }
      if (filters.endDate) {
        countQuery.where('timestamp', '<=', filters.endDate);
      }

      const [{ count }] = await countQuery.count('id as count');
      const total = Number(count || 0);
      const rows = await query.orderBy('timestamp', 'desc').limit(limit).offset(offset);

      return {
        data: rows,
        pagination: {
          page,
          limit,
          total,
          pages: Math.max(1, Math.ceil(total / limit))
        }
      };
    }
  };
}

module.exports = buildAuditLogsRepository;
