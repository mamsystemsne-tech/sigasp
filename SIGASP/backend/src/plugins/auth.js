/**
 * Plugin d'authentification.
 *
 * Assure l'authentification JWT, la génération de tokens et la gestion des
 * permissions par rôle via les décorateurs Fastify.
 */

const fp = require("fastify-plugin");
const { env } = require("../config/env");
const { hashPassword, signAccessToken, verifyAccessToken, verifyPassword } = require("../common/auth");
const { createError } = require("../common/errors");
const { getPermissionsForRole, requirePermission } = require("../common/rbac");
const buildRefreshTokenService = require("../common/refreshTokens");

async function authPlugin(fastify) {
  const refreshTokens = buildRefreshTokenService({
    db: fastify.db,
    expiresInDays: env.refreshTokenExpiresInDays
  });

  // Expose les fonctions d'authentification et de contrôle d'accès.
  fastify.decorate("auth", {
    hashPassword,
    verifyPassword,
    requirePermission,
    /**
     * Retourne un garde d'accès qui vérifie le rôle de l'utilisateur.
     *
     * @param {string|string[]} roleOrRoles Rôles autorisés pour accéder au resource.
     */
    requireRole(roleOrRoles) {
      return async function requireRoleGuard(request) {
        if (!request.user) {
          throw createError("Authentification requise", 401);
        }

        const roles = Array.isArray(roleOrRoles) ? roleOrRoles : [roleOrRoles];
        if (!roles.includes(request.user.role)) {
          throw createError("Role insuffisant", 403, {
            requiredRoles: roles,
            role: request.user.role
          });
        }
      };
    },
    signAccessToken(payload) {
      return signAccessToken(payload, env.jwtSecret, env.jwtExpiresIn);
    },
    verifyAccessToken(token) {
      return verifyAccessToken(token, env.jwtSecret);
    },
    refreshTokens
  });

  // Décorateur pour valider le JWT et enrichir request.user.
  /**
   * Vérifie la présence du JWT Authorization et enrichit request.user.
   *
   * En cas de jeton manquant ou invalide, une erreur 401 est levée.
   */
  fastify.decorate("authenticate", async (request) => {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw createError("Token d'authentification manquant", 401);
    }

    const token = authHeader.substring(7);
    let payload;
    try {
      payload = fastify.auth.verifyAccessToken(token);
    } catch (error) {
      throw createError("Token invalide ou expire", 401);
    }
    const organizationId = payload.organizationId ?? payload.organization_id ?? null;
    const tenantId = payload.tenantId ?? payload.tenant_id ?? organizationId;

    request.user = {
      ...payload,
      organizationId,
      organization_id: organizationId,
      tenantId,
      tenant_id: tenantId,
      isPlatformAdmin: payload.role === 'ADMIN' || payload.role === 'SUPER_ADMIN',
      is_platform_admin: payload.role === 'ADMIN' || payload.role === 'SUPER_ADMIN'
    };
    // Ensure canonical `id` property is present for downstream code
    request.user.id = payload.id ?? payload.user_id ?? payload.sub ?? request.user.id;
  });

}


module.exports = fp(authPlugin);
