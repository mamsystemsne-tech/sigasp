/**
 * Routes module for notifications.
 *
 * Fournit un aperçu simple des notifications/alertes pour l'UI SDL.
 */

async function notificationsRoutes(fastify) {
  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("notifications:read")]
    },
    async (request) => {
      const organizationId = request.user?.organizationId ?? request.user?.organization_id;

      const count = async (table) => {
        try {
          const q = fastify.db(table).count("* as count");
          if (organizationId !== undefined && organizationId !== null) {
            q.where({ organization_id: organizationId });
          }
          const [{ count }] = await q;
          return Number(count || 0);
        } catch (err) {
          return 0;
        }
      };

      const alerts = await count("alerts");
      const pendingSyncs = await count("sync_queue");

      return {
        module: "notifications",
        items: [
          { key: "alerts", label: "Alertes", count: alerts },
          { key: "sync_conflicts", label: "Sync en erreur", count: pendingSyncs }
        ]
      };
    }
  );
}

module.exports = notificationsRoutes;
