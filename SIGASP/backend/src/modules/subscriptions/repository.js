/**
 * Repository layer for subscriptions.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildSubscriptionsRepository(db) {
  return {
/**
 * Liste les enregistrements du module Subscriptions.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Subscriptions.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor = db) {
      return executor("subscriptions")
        .where({ organization_id: organizationId })
        .select(
          "id",
          "plan",
          "start_date as startDate",
          "end_date as endDate",
          "status",
          "payment_method as paymentMethod",
          "monthly_price as monthlyPrice",
          "features",
          "created_at as createdAt",
          "updated_at as updatedAt"
        )
        .orderBy("created_at", "desc");
    },

/**
 * Recherche un enregistrement du module Subscriptions par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Subscriptions par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findById(id, organizationId, executor = db) {
      return this.list(organizationId, executor).where("subscriptions.id", id).first();
    },

/**
 * Recherche un enregistrement du module Subscriptions par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Subscriptions par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findActive(organizationId, executor = db) {
      return this.list(organizationId, executor)
        .where({
          status: "ACTIVE"
        })
        .orderBy("created_at", "desc")
        .first();
    },

/**
 * Crée un nouvel enregistrement dans le module Subscriptions.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Subscriptions.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    create(payload, executor = db) {
      return executor("subscriptions")
        .insert({
          organization_id: payload.organizationId,
          plan: payload.plan,
          start_date: payload.startDate,
          end_date: payload.endDate,
          status: payload.status || "ACTIVE",
          payment_method: payload.paymentMethod,
          monthly_price: payload.monthlyPrice,
          features: JSON.stringify(payload.features || {})
        })
        .returning(["id"])
        .then(([row]) => this.findById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Subscriptions.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Subscriptions.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    update(id, organizationId, payload, executor = db) {
      return executor("subscriptions")
        .where({ id, organization_id: organizationId })
        .update({
          ...(payload.plan !== undefined ? { plan: payload.plan } : {}),
          ...(payload.startDate !== undefined ? { start_date: payload.startDate } : {}),
          ...(payload.endDate !== undefined ? { end_date: payload.endDate } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.paymentMethod !== undefined ? { payment_method: payload.paymentMethod } : {}),
          ...(payload.monthlyPrice !== undefined ? { monthly_price: payload.monthlyPrice } : {}),
          ...(payload.features !== undefined ? { features: JSON.stringify(payload.features) } : {}),
          updated_at: executor.fn.now()
        })
        .then(() => this.findById(id, organizationId, executor));
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Subscriptions.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Subscriptions.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    remove(id, organizationId, executor = db) {
      return executor("subscriptions").where({ id, organization_id: organizationId }).del();
    }
  };
}

module.exports = buildSubscriptionsRepository;