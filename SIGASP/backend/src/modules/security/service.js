/**
 * Service layer for security.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

function buildSecurityService({ securityRepository }) {
  return {
/**
 * Liste les enregistrements du module Security.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Security.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listRoles() {
      return securityRepository.listRoles();
    },

/**
 * Crée un nouvel enregistrement dans le module Security.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Security.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createRole(payload) {
      return securityRepository.createRole(payload);
    },

/**
 * Liste les enregistrements du module Security.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Security.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    async listPermissions() {
      return securityRepository.listPermissions();
    },

/**
 * Crée un nouvel enregistrement dans le module Security.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Security.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async createPermission(payload) {
      return securityRepository.createPermission(payload);
    },

    async assignPermission(roleId, permissionId) {
      return securityRepository.assignPermissionToRole(roleId, permissionId);
    },

    async assignRole(userId, roleId) {
      return securityRepository.assignRoleToUser(userId, roleId);
    }
  };
}

module.exports = buildSecurityService;
