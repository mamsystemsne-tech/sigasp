/**
 * Service layer for stock.
 *
 * Implémente la logique métier, les validations cross-entité, et les règles
 * d’intégrité. Le service orchestre les appels vers le repository et
 * transforme les payloads selon les besoins métier.
 */

const { stockOperationSchema, z } = require("../../common/schemas");
const { createError } = require("../../common/errors");
const { getTenantContext } = require("../../common/tenant");
const { validate } = require("../../common/validation");

const stockEntrySchema = z.object({
  productId: z.coerce.number().int().positive(),
  operation: stockOperationSchema,
  quantity: z.coerce.number().int().positive(),
  referenceCode: z.string().optional().nullable(),
  reason: z.string().min(2),
  metadata: z.record(z.any()).optional()
});

function buildStockService({ stockRepository, productsRepository }) {
  return {
/**
 * Liste les enregistrements du module Stock.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
/**
 * Liste les enregistrements du module Stock.
 *
 * Retourne la collection filtrée par organisation et état logique.
 */
    list(organizationId, tenantId, executor) {
      return stockRepository.list(organizationId, tenantId, executor);
    },

/**
 * Retourne un enregistrement du module Stock par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
/**
 * Retourne un enregistrement du module Stock par identifiant.
 *
 * Lève une erreur si l’entité est introuvable pour l’organisation.
 */
    async getById(id, organizationId, tenantId, executor) {
      const entry = await stockRepository.findById(id, organizationId, tenantId, executor);

      if (!entry) {
        throw createError("Mouvement de stock introuvable", 404);
      }

      return entry;
    },

/**
 * Crée un nouvel enregistrement dans le module Stock.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
/**
 * Crée un nouvel enregistrement dans le module Stock.
 *
 * Insère les données validées en base et retourne l’entité créée.
 */
    async create(payload, userId, organizationContext, executor) {
      const { organizationId, tenantId } = getTenantContext(organizationContext);
      const input = validate(stockEntrySchema, payload);
      const product = await productsRepository.findByIdInTenant(
        input.productId,
        organizationId,
        tenantId,
        executor
      );

      if (!product) {
        throw createError("Produit introuvable", 404);
      }

      // Serialize concurrent movements for this product in PostgreSQL before
      // deriving its balance from the immutable ledger.
      await stockRepository.lockProductForStockChange(input.productId, organizationId, tenantId, executor);
      const currentStock = await stockRepository.getCurrentStock(input.productId, organizationId, tenantId, executor);
      if (input.operation === "OUT" && currentStock < input.quantity) {
        throw createError("Stock insuffisant", 400, {
          currentStock,
          requested: input.quantity
        });
      }

      return stockRepository.create(
        {
          ...input,
          createdBy: userId,
          organizationId,
          tenantId
        },
        executor
      );
    },

/**
 * Met à jour un enregistrement existant du module Stock.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
/**
 * Met à jour un enregistrement existant du module Stock.
 *
 * Applique les changements au bon ID/organisation et renvoie la version mise à jour.
 */
    async update(id, organizationId, tenantId, payload, executor) {
      const current = await stockRepository.findById(id, organizationId, tenantId, executor);

      if (!current) {
        throw createError("Mouvement de stock introuvable", 404);
      }

      void payload;
      throw createError(
        "Un mouvement de stock est immuable. Enregistrez un mouvement correctif de sens inverse.",
        409,
        null,
        "STOCK_ENTRY_IMMUTABLE"
      );
    },

/**
 * Supprime ou marque comme supprimé un enregistrement du module Stock.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
/**
 * Supprime ou marque comme supprimé un enregistrement du module Stock.
 *
 * Vérifie l’existence avant suppression et renvoie un statut adapté.
 */
    async remove(id, organizationId, tenantId, executor) {
      const current = await stockRepository.findById(id, organizationId, tenantId, executor);
      if (!current) throw createError("Mouvement de stock introuvable", 404);
      throw createError(
        "Un mouvement de stock est immuable. Enregistrez un mouvement correctif de sens inverse.",
        409,
        null,
        "STOCK_ENTRY_IMMUTABLE"
      );
    },

    async stockSummary(productId, organizationId, tenantId, executor) {
      const product = await productsRepository.findByIdInTenant(
        productId,
        organizationId,
        tenantId,
        executor
      );

      if (!product) {
        throw createError("Produit introuvable", 404);
      }

      return {
        product,
        currentStock: await stockRepository.getCurrentStock(productId, organizationId, tenantId, executor)
      };
    }
  };
}

module.exports = buildStockService;
