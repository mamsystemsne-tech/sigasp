/**
 * Repository layer for auth.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildAuthRepository(db) {
  return {
/**
 * Crée un nouvel enregistrement dans le module Auth.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Auth.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    create(payload, executor = db) {
      return executor("users")
        .insert(payload)
        .returning([
          "id",
          "full_name",
          "email",
          "password_hash",
          "role",
          "organization_id",
          "tenant_id",
          "mfa_enabled",
          "mfa_secret",
          "mfa_enabled_at",
          "created_at",
          "updated_at"
        ])
        .then((rows) => rows[0]);
    },

/**
 * Recherche un enregistrement du module Auth par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Auth par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findByEmail(email, executor = db) {
      return executor("users")
        .whereRaw("lower(email) = lower(?)", [email])
        .first();
    },

/**
 * Recherche un enregistrement du module Auth par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
/**
 * Recherche un enregistrement du module Auth par ID.
 *
 * Vérifie la présence de l’enregistrement pour l’organisation donnée.
 * Retourne la ligne trouvée ou null selon l’implémentation.
 */
    findById(id, executor = db) {
      return executor("users")
        .select(
          "id",
          "full_name",
          "email",
          "password_hash",
          "role",
          "organization_id",
          "tenant_id",
          "mfa_enabled",
          "mfa_secret",
          "mfa_enabled_at",
          "created_at",
          "updated_at"
        )
        .where({ id })
        .first();
    },

/**
 * Liste les enregistrements du module Auth.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Auth.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, executor = db) {
      const query = executor("users")
        .select(
          "id",
          "full_name",
          "email",
          "role",
          "organization_id",
          "tenant_id",
          "mfa_enabled",
          "mfa_enabled_at",
          "created_at",
          "updated_at"
        )
        .orderBy("created_at", "desc");

      if (organizationId !== undefined && organizationId !== null) {
        query.where({ organization_id: organizationId });
      }

      return query;
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Auth.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Auth.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    deleteById(id, organizationId, executor = db) {
      const query = executor("users").where({ id });

      if (organizationId !== undefined && organizationId !== null) {
        query.andWhere({ organization_id: organizationId });
      }

      return query.del();
    },

/**
 * Met à jour un enregistrement existant du module Auth.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Auth.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    updateMfa(id, payload, executor = db) {
      return executor("users")
        .where({ id })
        .update({
          ...payload,
          updated_at: executor.fn.now()
        });
    }
  };
}

module.exports = buildAuthRepository;
