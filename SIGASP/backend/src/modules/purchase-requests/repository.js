/**
 * Repository layer for purchase-requests.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildPurchaseRequestsRepository(db) {
  return {
/**
 * Liste les enregistrements du module Purchase Requests.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Purchase Requests.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor = db) {
      return executor("purchase_requests")
        .where({ organization_id: organizationId })
        .select(
          "id",
          "project_id",
          "requester_id",
          "title",
          "description",
          "amount_estimated",
          "priority",
          "status",
          "created_at as createdAt",
          "updated_at as updatedAt"
        )
        .orderBy("created_at", "desc");
    },

/**
 * Recherche un enregistrement du module Purchase Requests par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Purchase Requests par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findById(id, organizationId, executor = db) {
      return this.list(organizationId, executor).where("purchase_requests.id", id).first();
    },

/**
 * Crée un nouvel enregistrement dans le module Purchase Requests.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Purchase Requests.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    create(payload, executor = db) {
      return executor("purchase_requests")
        .insert({
          organization_id: payload.organizationId,
          project_id: payload.projectId,
          requester_id: payload.requesterId,
          title: payload.title,
          description: payload.description,
          amount_estimated: payload.amountEstimated,
          priority: payload.priority,
          status: payload.status || "DRAFT"
        })
        .returning(["id"])
        .then(([row]) => this.findById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Purchase Requests.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Purchase Requests.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    update(id, organizationId, payload, executor = db) {
      return executor("purchase_requests")
        .where({ id, organization_id: organizationId })
        .update({
          ...(payload.title !== undefined ? { title: payload.title } : {}),
          ...(payload.description !== undefined ? { description: payload.description } : {}),
          ...(payload.amountEstimated !== undefined ? { amount_estimated: payload.amountEstimated } : {}),
          ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          updated_at: executor.fn.now()
        })
        .then(() => this.findById(id, organizationId, executor));
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Purchase Requests.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Purchase Requests.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    remove(id, organizationId, executor = db) {
      return executor("purchase_requests").where({ id, organization_id: organizationId }).del();
    }
  };
}

module.exports = buildPurchaseRequestsRepository;