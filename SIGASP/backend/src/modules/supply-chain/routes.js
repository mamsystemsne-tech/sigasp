/**
 * Routes module for supply-chain.
 *
 * Fournit un aperçu consolidé (counts, derniers éléments) pour l'UI SDL.
 */

async function supplyChainRoutes(fastify) {
  fastify.get(
    "/",
    {
      preHandler: [fastify.authenticate, fastify.auth.requirePermission("supply-chain:read")]
    },
    async (request) => {
      const organizationId = request.user?.organizationId ?? request.user?.organization_id;

      const countByTable = async (table) => {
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

      const warehouses = await countByTable("warehouses");
      const warehouseTransfers = await countByTable("warehouse_transfers");
      const internalTransfers = await countByTable("internal_transfers");
      const receivings = await countByTable("receivings");
      const stockEntries = await countByTable("stock");

      return {
        module: "supply-chain",
        items: [
          { key: "warehouses", label: "Entrepôts", count: warehouses },
          { key: "warehouse_transfers", label: "Transferts entre entrepôts", count: warehouseTransfers },
          { key: "internal_transfers", label: "Transferts internes", count: internalTransfers },
          { key: "receivings", label: "Réceptions", count: receivings },
          { key: "stock_entries", label: "Mouvements stock", count: stockEntries }
        ]
      };
    }
  );
}

module.exports = supplyChainRoutes;
