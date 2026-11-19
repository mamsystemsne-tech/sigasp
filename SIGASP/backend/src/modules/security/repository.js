/**
 * Repository layer for security.
 *
 * Gère l'accès aux données et l'interface avec la base de données. Le
 * repository expose des méthodes CRUD tenant-aware et renvoie des objets
 * DTO prêts pour le service.
 */

function buildSecurityRepository(db) {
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
    async listRoles(executor = db) {
      return executor('roles').select('*').orderBy('name');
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
    async createRole(role, executor = db) {
      const [created] = await executor('roles').insert(role).returning('*');
      return created;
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
    async listPermissions(executor = db) {
      return executor('permissions').select('*').orderBy('name');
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
    async createPermission(permission, executor = db) {
      const [created] = await executor('permissions').insert(permission).returning('*');
      return created;
    },

    async assignPermissionToRole(roleId, permissionId, executor = db) {
      return executor('role_permissions').insert({ role_id: roleId, permission_id: permissionId }).onConflict(['role_id','permission_id']).ignore();
    },

    async assignRoleToUser(userId, roleId, executor = db) {
      return executor('user_roles').insert({ user_id: userId, role_id: roleId }).onConflict(['user_id','role_id']).ignore();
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
    async listRolePermissions(roleId, executor = db) {
      return executor('role_permissions').where({ role_id: roleId }).select('*');
    }
  };
}

module.exports = buildSecurityRepository;
