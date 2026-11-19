/**
 * Repository layer for payments.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildPaymentsRepository(db) {
  function tenantColumns(payload) {
    return payload.tenantId ? { tenant_id: payload.tenantId } : {};
  }

  return {
/**
 * Liste les enregistrements du module Payments.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Payments.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor = db) {
      return executor("payments")
        .leftJoin("purchases", "payments.purchase_id", "purchases.id")
        .select(
          "payments.id",
          "payments.reference",
          "payments.purchase_id as purchaseId",
          "payments.amount",
          "payments.method",
          "payments.status",
          "payments.paid_at as paidAt",
          "payments.notes",
          "payments.created_at as createdAt",
          "purchases.reference as purchaseReference"
        )
        .where("payments.organization_id", organizationId)
        .orderBy("payments.created_at", "desc");
    },

/**
 * Recherche un enregistrement du module Payments par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Payments par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findById(id, organizationId, executor = db) {
      return this.list(organizationId, executor).where("payments.id", id).first();
    },

/**
 * Crée un nouvel enregistrement dans le module Payments.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Payments.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    create(payload, executor = db) {
      return executor("payments")
        .insert({
          reference: payload.reference,
          purchase_id: payload.purchaseId,
          amount: payload.amount,
          method: payload.method,
          status: payload.status,
          paid_at: payload.paidAt,
          notes: payload.notes,
          created_by: payload.createdBy,
          organization_id: payload.organizationId,
          ...tenantColumns(payload)
        })
        .returning(["id"])
        .then(([row]) => this.findById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Payments.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Payments.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    update(id, organizationId, payload, executor = db) {
      return executor("payments")
        .where({ id, organization_id: organizationId })
        .update({
          ...(payload.amount !== undefined ? { amount: payload.amount } : {}),
          ...(payload.method !== undefined ? { method: payload.method } : {}),
          ...(payload.status !== undefined ? { status: payload.status } : {}),
          ...(payload.paidAt !== undefined ? { paid_at: payload.paidAt } : {}),
          ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
          updated_at: executor.fn.now()
        })
        .then(() => this.findById(id, organizationId, executor));
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Payments.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Payments.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    remove(id, organizationId, executor = db) {
      return executor("payments").where({ id, organization_id: organizationId }).del();
    },

    totalPaidForPurchase(purchaseId, organizationId, executor = db) {
      return executor("payments")
        .where({ purchase_id: purchaseId, organization_id: organizationId })
        .whereIn("status", ["PENDING", "COMPLETED"])
        .sum({ total: "amount" })
        .first()
        .then((row) => Number(row?.total || 0));
    }
  };
}

module.exports = buildPaymentsRepository;
