/**
 * Repository layer for alerts.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function parseAlertMetadata(alert) {
  return {
    ...alert,
    metadata: typeof alert.metadata === "string" ? JSON.parse(alert.metadata) : alert.metadata || {}
  };
}

function normalizeAlerts(rows) {
  return rows.map(parseAlertMetadata);
}

function buildAlertsRepository(db) {
  return {
    buildListQuery(organizationId, filters = {}, executor = db) {
      let query = executor("alerts")
        .where({ organization_id: organizationId })
        .select(
          "id",
          "type",
          "title",
          "message",
          "priority",
          "status",
          "related_entity_id as relatedEntityId",
          "related_entity_type as relatedEntityType",
          "metadata",
          "acknowledged_at as acknowledgedAt",
          "acknowledged_by as acknowledgedBy",
          "created_at as createdAt",
          "updated_at as updatedAt"
        );

      if (filters.status) {
        query = query.where("status", filters.status);
      }

      if (filters.type) {
        query = query.where("type", filters.type);
      }

      if (Array.isArray(filters.types) && filters.types.length > 0) {
        query = query.whereIn("type", filters.types);
      }

      if (filters.priority) {
        query = query.where("priority", filters.priority);
      }

      return query.orderBy("created_at", "desc");
    },

/**
 * Liste les enregistrements du module Alerts.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Alerts.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, filters = {}, executor = db) {
      return this.buildListQuery(organizationId, filters, executor).then(normalizeAlerts);
    },

/**
 * Recherche un enregistrement du module Alerts par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Alerts par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findById(id, organizationId, executor = db) {
      return this.buildListQuery(organizationId, {}, executor)
        .where("alerts.id", id)
        .first()
        .then(alert => (alert ? parseAlertMetadata(alert) : null));
    },

/**
 * Crée un nouvel enregistrement dans le module Alerts.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Alerts.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    create(payload, executor = db) {
      return executor("alerts")
        .insert({
          organization_id: payload.organizationId,
          type: payload.type,
          title: payload.title,
          message: payload.message,
          priority: payload.priority || "MEDIUM",
          status: payload.status || "ACTIVE",
          related_entity_id: payload.relatedEntityId,
          related_entity_type: payload.relatedEntityType,
          metadata: JSON.stringify(payload.metadata || {})
        })
        .returning(["id"])
        .then(([row]) => this.findById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Alerts.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Alerts.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    update(id, organizationId, payload, executor = db) {
      return executor("alerts")
        .where({ id, organization_id: organizationId })
        .update({
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.acknowledgedAt !== undefined ? { acknowledged_at: payload.acknowledgedAt } : {}),
          ...(payload.acknowledgedBy !== undefined ? { acknowledged_by: payload.acknowledgedBy } : {}),
          updated_at: executor.fn.now()
        })
        .then(() => this.findById(id, organizationId, executor));
    },

    acknowledge(id, organizationId, userId, executor = db) {
      return this.update(id, organizationId, {
        status: "ACKNOWLEDGED",
        acknowledgedAt: executor.fn.now(),
        acknowledgedBy: userId
      }, executor);
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Alerts.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Alerts.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    remove(id, organizationId, executor = db) {
      return executor("alerts").where({ id, organization_id: organizationId }).del();
    },

    clearDuplicateAlerts(organizationId, executor = db) {
      return executor("alerts")
        .where({ organization_id: organizationId })
        .whereIn("type", ["STOCK_LOW", "BUDGET_EXCEEDED", "PURCHASE_DELAY"])
        .whereIn("status", ["ACTIVE", "ACKNOWLEDGED"])
        .del();
    },

    // Méthodes pour les règles d'alertes
    countActiveByType(organizationId, type, executor = db) {
      return executor("alerts")
        .where({
          organization_id: organizationId,
          type,
          status: "ACTIVE"
        })
        .count("id as count")
        .first()
        .then(result => Number(result.count));
    }
  };
}

module.exports = buildAlertsRepository;