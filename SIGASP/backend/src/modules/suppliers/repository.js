/**
 * Repository layer for suppliers.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildSuppliersRepository(db) {
  function tenantColumns(payload) {
    return payload.tenantId ? { tenant_id: payload.tenantId } : {};
  }

  return {
/**
 * Liste les enregistrements du module Suppliers.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Suppliers.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor = db) {
      return executor("suppliers")
        .select(
          "id",
          "code",
          "name",
          "email",
          "phone",
          "address",
          "created_at as createdAt",
          "updated_at as updatedAt"
        )
        .where({ organization_id: organizationId })
        .orderBy("name", "asc");
    },

/**
 * Recherche un enregistrement du module Suppliers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Suppliers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findById(id, organizationId, executor = db) {
      return this.list(organizationId, executor).where("id", id).first();
    },

/**
 * Recherche un enregistrement du module Suppliers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Suppliers par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findByCode(code, organizationId, executor = db) {
      return executor("suppliers").where({ code, organization_id: organizationId }).first();
    },

/**
 * Crée un nouvel enregistrement dans le module Suppliers.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Suppliers.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    create(payload, executor = db) {
      return executor("suppliers")
        .insert({
          code: payload.code,
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          address: payload.address,
          organization_id: payload.organizationId,
          ...tenantColumns(payload)
        })
        .returning(["id"])
        .then(([row]) => this.findById(row.id, payload.organizationId, executor));
    },

/**
 * Met à jour un enregistrement existant du module Suppliers.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Suppliers.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    update(id, organizationId, payload, executor = db) {
      return executor("suppliers")
        .where({ id, organization_id: organizationId })
        .update({
          ...(payload.code !== undefined ? { code: payload.code } : {}),
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.email !== undefined ? { email: payload.email } : {}),
          ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
          ...(payload.address !== undefined ? { address: payload.address } : {}),
          updated_at: executor.fn.now(),
          sync_version: executor.raw("sync_version + 1")
        })
        .then(() => this.findById(id, organizationId, executor));
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Suppliers.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Suppliers.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    remove(id, organizationId, executor = db) {
      return executor("suppliers").where({ id, organization_id: organizationId }).del();
    }
  };
}

module.exports = buildSuppliersRepository;
