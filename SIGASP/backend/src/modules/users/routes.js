/**
 * Routes module for users (proxy-lite).
 *
 * Expose un endpoint /api/users qui retourne une liste légère d'utilisateurs
 * pour les vues SDL sans réutiliser toute la logique du module `auth`.
 */

async function usersRoutes(fastify) {
  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("auth:read")]
    },
    async (request) => {
      // Retourne une liste paginée sommaire
      const rows = await fastify.db("users").select("id", "full_name as fullName", "email", "role").orderBy("created_at", "desc").limit(50);
      return rows || [];
    }
  );
}

module.exports = usersRoutes;
